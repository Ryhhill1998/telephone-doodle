variable "project_id" {
  description = "GCP project id (globally unique, chosen in Step 0)."
  type        = string
  default     = "telephone-doodle-9e7a70a4"
}

variable "project_name" {
  description = "Human-readable project display name."
  type        = string
  default     = "Telephone Doodle"
}

variable "region" {
  description = "GCP region for all resources (Cloud Run, Artifact Registry)."
  type        = string
  default     = "europe-west2"
}

variable "github_repo" {
  description = "GitHub \"owner/repo\" allowed to assume the deploy service account via Workload Identity Federation."
  type        = string
  default     = "Ryhhill1998/telephone-doodle"
}

variable "billing_account_id" {
  description = "Billing account to link the project to, e.g. 011D5B-C81693-4181D1."
  type        = string
}

variable "billing_currency_code" {
  description = "ISO 4217 currency code of the billing account, e.g. GBP."
  type        = string
}

variable "budget_alert_email" {
  description = "Email address for budget alert notifications."
  type        = string
}

# Rate limits and abuse-protection caps, mirroring backend/settings.py's
# defaults (Step 6) so production starts out matching local dev.
variable "rate_limit_create_room_per_minute" {
  type    = number
  default = 5
}

variable "rate_limit_join_per_minute" {
  type    = number
  default = 20
}

variable "rate_limit_failed_join_per_minute" {
  type    = number
  default = 10
}

variable "max_ws_connections_per_ip" {
  type    = number
  default = 40
}

variable "max_ws_messages_per_second" {
  type    = number
  default = 20
}

variable "max_rooms" {
  type    = number
  default = 200
}

variable "max_ws_connections_total" {
  type    = number
  default = 1000
}
