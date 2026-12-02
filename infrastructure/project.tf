# The GCP project itself. Created here (not by hand) so project creation is
# reproducible and auditable like everything else: nothing about it is
# sensitive, and nothing requires it to exist before Terraform can run.
resource "google_project" "this" {
  project_id      = var.project_id
  name            = var.project_name
  billing_account = var.billing_account_id
  deletion_policy = "DELETE"
}
