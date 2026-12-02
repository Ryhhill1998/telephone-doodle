output "cloud_run_url" {
  value = google_cloud_run_v2_service.api.uri
}

output "hosting_url" {
  value = "https://${var.project_id}.web.app"
}

output "artifact_registry_path" {
  value = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.api.repository_id}"
}

output "deploy_service_account_email" {
  value = google_service_account.deploy.email
}

output "workload_identity_provider" {
  value = google_iam_workload_identity_pool_provider.github.name
}
