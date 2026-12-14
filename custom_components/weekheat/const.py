"""Names every layer of Weekheat shares. Holds only constants of Home Assistant's world (the
integration's domain); the heating's own values are in `domain/constants.py` (guideline D5).
"""

DOMAIN = "weekheat"  # the integration's domain: its folder, its config entries, its entity ids
SUBENTRY_ROOM = "room"  # the sub-entry type of a room (*+ Add room*)
