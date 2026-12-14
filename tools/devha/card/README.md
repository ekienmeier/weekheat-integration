# weekheat-card in the test instance

The blueprints of weekheat-card v0.15.0 (`~/dev/weekheat`, commit 66f1344), copied unchanged so the
test instance runs the card like the live Home Assistant does and Weekheat's import can be tried
end to end (decisions.md, round 6, point 9). `compose.yaml` mounts them read-only where Home
Assistant keeps blueprints imported to the folder `ekienmeier/`; `configuration.yaml` makes two
rooms from them. Copy them again if weekheat-card gets a fix that changes them.
