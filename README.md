# Weekheat Integration

A Home Assistant integration for heating plans on heat-only thermostats (radiator valves with one
setpoint): named day plans per room, a week that says which plan a working day uses, a free-day plan,
and one decision per day for the whole home whether it is a working day or a free day.

It is the successor of [weekheat-card](https://github.com/ekienmeier/weekheat-card), which does the same
with a dashboard card and blueprints. As an integration, Weekheat is configured where Home Assistant
keeps configuration (Settings → Devices & services → Weekheat), each room is a device with its own
entities, and one install brings the frontend (a Weekheat page in the sidebar and a card per room).

## Status

Planning. Nothing to install yet. The decisions so far, and the open questions, are in
[docs/decisions.md](docs/decisions.md). Until this integration is ready, weekheat-card stays in use
and gets fixes only.

## License

MIT, see [LICENSE](LICENSE). Like weekheat-card, modelled on
[Temperate](https://github.com/xman2000/temperate-card).
