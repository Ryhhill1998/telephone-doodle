terraform {
  required_version = "~> 1.17"

  backend "gcs" {
    bucket = "telephone-doodle-9e7a70a4-tfstate"
    prefix = "terraform/state"
  }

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
