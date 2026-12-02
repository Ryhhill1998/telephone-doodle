# Remote state (GCS bucket) is added here once the bucket exists.
# Until then this runs on local state for `fmt` / `validate` / `plan` only.

terraform {
  required_version = "~> 1.17"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.12"
    }
    google-beta = {
      source  = "hashicorp/google-beta"
      version = "~> 8.12"
    }
  }
}

provider "google" {
  region                = var.region
  user_project_override = true
  billing_project       = var.project_id
}

provider "google-beta" {
  region                = var.region
  user_project_override = true
  billing_project       = var.project_id
}
