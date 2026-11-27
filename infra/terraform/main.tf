# 1. Edge Key-Value Store for Session-Isolated & Canonical Playground State
resource "cloudflare_workers_kv_namespace" "state" {
  account_id = var.cloudflare_account_id
  title      = "${var.pages_project_name}-state-kv"
}

locals {
  optional_plain_env = {
    for k, v in {
      OTLP_ENDPOINT        = var.otlp_endpoint
      GCP_PROJECT_ID       = var.gcp_project_id
      FIRESTORE_COLLECTION = var.gcp_project_id != "" ? var.firestore_collection : ""
    } : k => { type = "plain_text", value = v } if v != ""
  }

  optional_secret_env = {
    for k, v in {
      OTLP_AUTH_HEADER         = var.otlp_auth_header
      GCP_SERVICE_ACCOUNT_JSON = var.gcp_service_account_json
    } : k => { type = "secret_text", value = v } if v != ""
  }
}

# 2. Cloudflare Pages Project (Direct Upload via GitHub Actions Wrangler)
resource "cloudflare_pages_project" "portfolio" {
  account_id        = var.cloudflare_account_id
  name              = var.pages_project_name
  production_branch = "main"

  build_config = {
    build_command   = "npm run build"
    destination_dir = "dist"
  }

  deployment_configs = {
    production = {
      kv_namespaces = {
        STATE_KV = {
          namespace_id = cloudflare_workers_kv_namespace.state.id
        }
      }
      env_vars = merge(
        {
          ENVIRONMENT = {
            type  = "plain_text"
            value = "production"
          }
          RESET_WEBHOOK_SECRET = {
            type  = "secret_text"
            value = var.reset_webhook_secret
          }
        },
        local.optional_plain_env,
        local.optional_secret_env
      )
    }
    preview = {
      kv_namespaces = {
        STATE_KV = {
          namespace_id = cloudflare_workers_kv_namespace.state.id
        }
      }
      env_vars = {
        ENVIRONMENT = {
          type  = "plain_text"
          value = "preview"
        }
      }
    }
  }
}

# 3. Custom Domains Attached to Cloudflare Pages
resource "cloudflare_pages_domain" "apex" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = var.domain_name
}

resource "cloudflare_pages_domain" "www" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.portfolio.name
  name         = "www.${var.domain_name}"
}

# 4. Proxied DNS Records on 0trust.dev Zone (Zone owned by managed-infrastructure)
resource "cloudflare_dns_record" "apex" {
  zone_id = var.cloudflare_zone_id
  name    = "@"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "0trust.dev apex origin (Cloudflare Pages)"
}

resource "cloudflare_dns_record" "www" {
  zone_id = var.cloudflare_zone_id
  name    = "www"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "www.0trust.dev origin (Cloudflare Pages)"
}

resource "cloudflare_dns_record" "lab" {
  zone_id = var.cloudflare_zone_id
  name    = "lab"
  type    = "CNAME"
  content = "${var.pages_project_name}.pages.dev"
  proxied = true
  ttl     = 1
  comment = "lab.0trust.dev proxied origin for 0trust-lab-router Worker (lab.0trust.dev/*)"
}
