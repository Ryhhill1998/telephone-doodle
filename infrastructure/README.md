# Infrastructure bootstrap

Everything here is Terraform except three things, on purpose: the
remote-state bucket, the Neon project, and the database secret's value.

## Bootstrap

The project itself (`project.tf`) is created *by* Terraform, so the state
bucket can't exist before a first apply.

1. First apply, on local state — creates the project and everything except
   Cloud Run (which needs the secret's version, added in step 4):
   ```
   terraform -chdir=infrastructure init
   terraform -chdir=infrastructure apply
   ```
2. Create the state bucket and migrate state into it:
   ```
   gcloud storage buckets create gs://<project-id>-tfstate \
     --project=<project-id> --location=europe-west2 \
     --uniform-bucket-level-access
   gcloud storage buckets update gs://<project-id>-tfstate --versioning
   terraform -chdir=infrastructure init -migrate-state
   ```
3. Create the Neon project by hand, in the Neon console: region AWS
   `eu-west-2` (London), latest Postgres, database `doodle`, a role for the
   app. Copy the **pooled** connection string (Connect panel, "Connection
   pooling" on). Neon stays out of Terraform because the community provider
   is unofficial — a Terraform mistake must never be able to delete the
   database.
4. Add the secret value by hand, so it never appears in chat or shell
   history:
   ```
   gcloud secrets versions add database-url --project=<project-id> --data-file=-
   ```
   Paste the connection string when it waits for input, then Ctrl+D.
5. Second apply — Cloud Run comes up now the secret has a version:
   ```
   terraform -chdir=infrastructure apply
   ```
6. Set the GitHub repo variables from `terraform output`: `GCP_PROJECT_ID`,
   `GCP_REGION`, `ARTIFACT_REGISTRY_PATH`, `CLOUD_RUN_SERVICE`,
   `DEPLOY_SERVICE_ACCOUNT_EMAIL`, `WORKLOAD_IDENTITY_PROVIDER`,
   `VITE_API_URL` (the Cloud Run URL).

A from-scratch project can hit transient IAM/API-propagation failures (WIF,
Artifact Registry, Cloud Run) right after enabling an API — retry `apply`
after a minute or two. `versions.tf`'s providers set `user_project_override`
/ `billing_project`, and `apis.tf` enables `cloudbilling.googleapis.com`, so
that API quota attributes correctly for ADC-based auth (`google_billing_budget`
needs this explicitly).

## Deploys

`.github/workflows/deploy-api.yml` and `deploy-frontend.yml` (Step 16) deploy
on every push to `main` that touches `backend/**` or `frontend/**`
respectively, authenticated via the same Workload Identity Federation as this
bootstrap (`doodle-deploy`). Terraform is **not** run by either workflow;
infra changes stay manual (`terraform plan`, my approval, `terraform apply`),
as in the rest of this document.

- **API**: builds and pushes an image tagged with the commit SHA, deploys it
  with `--no-traffic --tag=candidate`, health-checks the candidate's own
  `/healthz`, then shifts all traffic to it and health-checks the live URL
  again. A failed post-switch check moves traffic straight back to the
  revision that was serving before the deploy.
- **Frontend**: builds with `VITE_API_URL` from the `VITE_API_URL` repo
  variable and runs `firebase deploy --only hosting`. Firebase Hosting keeps
  every previous release, so **rollback is one click**: Hosting dashboard →
  Release history → pick the previous release → **Rollback**. The scriptable
  equivalent is `firebase hosting:clone <project-id>:<version-id> <project-id>:live`.

## Verifying it worked

- `terraform -chdir=infrastructure plan` shows "No changes."
- `gcloud secrets versions list database-url --project=<project-id>` shows an
  enabled version.
- `terraform output cloud_run_url` answers on `/` (no `/healthz` until Step
  16 deploys the real API image).

## Tearing down

```
terraform -chdir=infrastructure destroy
```

Deletes the GCP project and everything in it (`secrets.tf`'s
`prevent_destroy` blocks the secret unless removed from state/lifecycle
first). Does **not** touch Neon — delete that in the Neon console separately,
if ever.
