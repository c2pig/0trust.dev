# 1. Edge Key-Value Store for Session-Isolated & Canonical Playground State
resource "cloudflare_workers_kv_namespace" "state" {
  account_id = var.cloudflare_account_id
  title      = "${var.pages_project_name}-state-kv"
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
      env_vars = {
        ENVIRONMENT = {
          type  = "plain_text"
          value = "production"
        }
        RESET_WEBHOOK_SECRET = {
          type  = "secret_text"
          value = var.reset_webhook_secret
        }
      }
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
