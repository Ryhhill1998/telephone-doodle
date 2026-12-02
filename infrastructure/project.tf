# The GCP project itself. Created here (not by hand) so project creation is
# reproducible and auditable like everything else -- unlike the three Step 15
# exceptions (state bucket, Neon project, secret value), nothing about this
# resource requires it to exist before Terraform can run, and nothing about it
# is sensitive.
resource "google_project" "this" {
  project_id      = var.project_id
  name            = var.project_name
  billing_account = var.billing_account_id
  deletion_policy = "DELETE"
}
