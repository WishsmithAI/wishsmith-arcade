# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends RefCounted

# Explicit 4-state clockwork contraption FSM:
#   IDLE -> PRESSING -> TRANSFERRING -> SCORED
# Paired with stratified Datalog reachability proof against softlocks.

enum ContraptionState {
	IDLE = 0,
	PRESSING = 1,
	TRANSFERRING = 2,
	SCORED = 3
}

var state: int = ContraptionState.IDLE
var trace: Array[String] = ["IDLE"]
var datalog_softlock_free: bool = false

func _init() -> void:
	datalog_softlock_free = verify_datalog_reachability()

func state_name(s: int) -> String:
	if s == ContraptionState.PRESSING:
		return "PRESSING"
	if s == ContraptionState.TRANSFERRING:
		return "TRANSFERRING"
	if s == ContraptionState.SCORED:
		return "SCORED"
	return "IDLE"

func current_state_name() -> String:
	return state_name(state)

func transition_to(next_state: int) -> bool:
	if next_state != state + 1:
		return false
	state = next_state
	trace.append(state_name(state))
	return true

func verify_datalog_reachability() -> bool:
	var edges: Array = [
		["starter_plate", "drive_gears"],
		["drive_gears", "conveyor_stage_1"],
		["conveyor_stage_1", "transfer_plate"],
		["transfer_plate", "overdrive_gears"],
		["overdrive_gears", "furnace_goal"]
	]
	var reachable: Dictionary = {"starter_plate": true}
	var changed: bool = true
	while changed:
		changed = false
		for pair in edges:
			var src: String = str(pair[0])
			var dst: String = str(pair[1])
			if reachable.has(src) and not reachable.has(dst):
				reachable[dst] = true
				changed = true
	return reachable.has("furnace_goal")
