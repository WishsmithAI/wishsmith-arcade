# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

const ROUND_FORMATS: Array[String] = [
	"trivia_grid",
	"prize_wheel_ratchet",
	"lightning_buzzer_lockout",
	"family_consensus_survey",
	"price_estimate_slider",
	"charade_sketch_clue",
	"grand_finale_wager"
]
const PEG_COUNT: int = 24
const GRAVITY: float = 18.0

@onready var prize_wheel: Node3D = $PrizeWheel24
@onready var host_actor: CharacterBody3D = $HostActor

var sim_time: float = 0.0
var wheel_angle: float = 0.0
var wheel_vel: float = 7.2
var last_peg: int = 0
var peg_clicks: int = 0
var round_index: int = 0
var lamport_clock: int = 1
var buzzer_mask: int = 0
var winner_seat: int = 255

func _physics_process(delta: float) -> void:
	sim_time += delta
	wheel_angle += wheel_vel * delta
	wheel_vel *= exp(-0.45 * delta)
	var cur_peg: int = int(floor((wheel_angle / TAU) * float(PEG_COUNT))) % PEG_COUNT
	if cur_peg != last_peg:
		last_peg = cur_peg
		peg_clicks += 1
		lamport_clock += 1
	if prize_wheel != null:
		prize_wheel.rotation.z = wheel_angle

	round_index = int(floor(sim_time * 2.5)) % ROUND_FORMATS.size()
	if peg_clicks >= 3 and winner_seat == 255:
		buzzer_mask |= 1
		winner_seat = 0

	if host_actor != null:
		var vx: float = cos(sim_time * 1.4) * 2.4
		host_actor.velocity.x = vx
		host_actor.velocity.z = 0.0
		if not host_actor.is_on_floor():
			host_actor.velocity.y -= GRAVITY * delta
		else:
			host_actor.velocity.y = 0.0
		host_actor.move_and_slide()

func get_sim_metrics() -> Dictionary:
	return {
		"ok": sim_time > 2.5 and peg_clicks > 0 and ROUND_FORMATS.size() == 7,
		"sim_time": sim_time,
		"peg_clicks": peg_clicks,
		"round_format": ROUND_FORMATS[round_index],
		"lamport_clock": lamport_clock,
		"winner_seat": winner_seat
	}
