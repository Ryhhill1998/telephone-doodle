data "google_billing_account" "this" {
  billing_account = var.billing_account_id

  depends_on = [google_project_service.this]
}

resource "google_monitoring_notification_channel" "budget_email" {
  project      = google_project.this.project_id
  display_name = "Telephone Doodle budget alerts"
  type         = "email"

  labels = {
    email_address = var.budget_alert_email
  }

  depends_on = [google_project_service.this]
}

resource "google_billing_budget" "monthly" {
  billing_account = data.google_billing_account.this.id
  display_name    = "Telephone Doodle monthly budget"

  budget_filter {
    projects = ["projects/${google_project.this.number}"]
  }

  amount {
    specified_amount {
      currency_code = var.billing_currency_code
      units         = "5"
    }
  }

  threshold_rules {
    threshold_percent = 0.2
  }
  threshold_rules {
    threshold_percent = 1.0
  }
  threshold_rules {
    threshold_percent = 1.0
    spend_basis       = "FORECASTED_SPEND"
  }

  all_updates_rule {
    monitoring_notification_channels = [google_monitoring_notification_channel.budget_email.id]
  }
}
