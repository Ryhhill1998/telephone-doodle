# Image is a placeholder; GitHub Actions deploys the real one and the
# lifecycle block stops Terraform from reverting that on the next apply.
resource "google_cloud_run_v2_service" "api" {
  project             = google_project.this.project_id
  name                = "doodle-api"
  location            = var.region
  deletion_protection = false

  template {
    service_account                  = google_service_account.runtime.email
    timeout                          = "3600s"
    max_instance_request_concurrency = 250

    scaling {
      min_instance_count = 0
      max_instance_count = 1
    }

    containers {
      image = "us-docker.pkg.dev/cloudrun/container/hello"

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }

      startup_probe {
        http_get {
          path = "/healthz"
        }
      }

      env {
        name  = "ALLOWED_ORIGINS"
        value = "https://${var.project_id}.web.app,https://${var.project_id}.firebaseapp.com"
      }

      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.database_url.secret_id
            version = "latest"
          }
        }
      }

      env {
        name  = "RATE_LIMIT_CREATE_ROOM_PER_MINUTE"
        value = tostring(var.rate_limit_create_room_per_minute)
      }
      env {
        name  = "RATE_LIMIT_JOIN_PER_MINUTE"
        value = tostring(var.rate_limit_join_per_minute)
      }
      env {
        name  = "RATE_LIMIT_FAILED_JOIN_PER_MINUTE"
        value = tostring(var.rate_limit_failed_join_per_minute)
      }
      env {
        name  = "MAX_WS_CONNECTIONS_PER_IP"
        value = tostring(var.max_ws_connections_per_ip)
      }
      env {
        name  = "MAX_WS_MESSAGES_PER_SECOND"
        value = tostring(var.max_ws_messages_per_second)
      }
      env {
        name  = "MAX_ROOMS"
        value = tostring(var.max_rooms)
      }
      env {
        name  = "MAX_WS_CONNECTIONS_TOTAL"
        value = tostring(var.max_ws_connections_total)
      }
    }
  }

  lifecycle {
    ignore_changes = [template[0].containers[0].image]
  }

  depends_on = [google_project_service.this]
}

resource "google_cloud_run_v2_service_iam_member" "public_invoker" {
  project  = google_project.this.project_id
  location = google_cloud_run_v2_service.api.location
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
