# Infrastructure bootstrap

How this project's GCP infrastructure was brought up from nothing, and how to
tear it down. Everything here is Terraform except three things, on purpose:
the remote-state bucket, the Neon project, and the database secret's value.

## Bootstrap order

The project itself (`project.tf`'s `google_project.this`) is created *by*
Terraform, which means the state bucket can't exist before the first apply —
there's no project yet to put it in. That fixes the order below:

1. **First apply, on local state.**
   ```
   terraform -chdir=infrastructure init
   terraform -chdir=infrastructure apply
   ```
   This creates the project, enables its APIs, and creates everything except
   the Cloud Run service — Cloud Run needs the database secret to already have
   a version (step 4 below), so it fails here with "Secret ... was not
   found". That's expected; rerunning `apply` later picks it up once the
   secret exists.

   Two things commonly go wrong on a from-scratch project, both harmless and
   both fixed by retrying:
   - **IAM/API propagation delay.** Resources that depend on an API enabled
     moments earlier (Workload Identity Federation, Artifact Registry, Cloud
     Run) can fail once with a permission or internal error right after that
     API is enabled. Wait a minute or two and run `apply` again.
   - **ADC quota project.** `gcloud auth application-default login`-based
     credentials don't automatically attribute API quota to the project
     Terraform manages — `google_billing_budget` in particular needs it
     explicit. `versions.tf`'s providers set `user_project_override = true`
     and `billing_project = var.project_id` so every call's quota is
     attributed correctly; `apis.tf` also enables
     `cloudbilling.googleapis.com`, which the billing-account lookup needs
     once that override is in place.

2. **Create the state bucket** (now the project exists), and migrate state
   into it:
   ```
   gcloud storage buckets create gs://<project-id>-tfstate \
     --project=<project-id> --location=europe-west2 \
     --uniform-bucket-level-access
   gcloud storage buckets update gs://<project-id>-tfstate --versioning
   terraform -chdir=infrastructure init -migrate-state
   ```
   `versions.tf`'s `backend "gcs"` block points at this bucket.

3. **Create the Neon project by hand**, in the Neon console: region AWS
   `eu-west-2` (London), the latest available Postgres version, a database
   `doodle`, and a role for the app (not the default admin role). Copy the
   **pooled** connection string (toggle "Connection pooling" on in the
   Connect panel) — our `psycopg` async pool expects the PgBouncer endpoint,
   not the direct one. Neon is deliberately outside Terraform: the community
   provider is unofficial, and a Terraform mistake must never be able to
   delete the database.

4. **Add the secret value by hand**, so it never appears in chat or shell
   history:
   ```
   gcloud secrets versions add database-url --project=<project-id> --data-file=-
   ```
   Paste the Neon connection string when it waits for input, then Ctrl+D.

5. **Second apply** — now the secret has a version, so Cloud Run comes up:
   ```
   terraform -chdir=infrastructure apply
   ```

6. **GitHub repo variables**, read straight from `terraform output`:
   `GCP_PROJECT_ID`, `GCP_REGION`, `ARTIFACT_REGISTRY_PATH`,
   `CLOUD_RUN_SERVICE`, `DEPLOY_SERVICE_ACCOUNT_EMAIL`,
   `WORKLOAD_IDENTITY_PROVIDER`, `VITE_API_URL` (the Cloud Run URL). None of
   these are sensitive, so they're `gh variable set`, not secrets.

## Verifying it worked

- `terraform -chdir=infrastructure plan` shows "No changes."
- `gcloud secrets versions list database-url --project=<project-id>` shows an
  enabled version.
- The Cloud Run URL from `terraform output cloud_run_url` answers (the
  placeholder image has no `/healthz` route, so check `/` instead until
  Step 16 deploys the real API image).

## Tearing down

```
terraform -chdir=infrastructure destroy
```

This deletes the GCP project and everything in it (budget, IAM, registry,
Cloud Run, the secret — `secrets.tf`'s `prevent_destroy` will block the
secret specifically unless removed from state or the lifecycle block first).
It does **not** touch Neon — that project only exists in the Neon console and
has to be deleted there separately, if ever.
