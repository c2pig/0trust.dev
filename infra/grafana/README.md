# Moved

Grafana dashboards, alert rules and their provisioner now live in `c2pig/managed-infrastructure` under `grafana/` (Terraform stack: `stacks/envs/prod/grafana`). They are applied by the `grafana.yml` workflow there, not from a workstation.

The files in this folder are the pre-move copy and are no longer applied. Make dashboard changes in managed-infrastructure.

Tracking: managed-infrastructure PR 86 and PR 88.
