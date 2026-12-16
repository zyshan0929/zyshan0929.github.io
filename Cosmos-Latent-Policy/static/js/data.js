/* SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
 * SPDX-License-Identifier: Apache-2.0
 */
/* Page configuration. A non-empty link shows its pill (Paper) on the cover; an empty one keeps the pill hidden. Code and Hugging Face are static "Coming soon" pills in index.html. */
window.CLP = {
  links: {
    paper: "assets/paper/Cosmos-Latent-Policy.pdf?v=20261215b"
  },
  film: {
    src1080: "assets/video/film-1080.mp4?v=202612161454",
    src720: "assets/video/film-720.mp4?v=202612161454"
  },
  /* RoboTwin 2.0: one policy rollout per task, assets/video/robotwin-<id>.mp4 with the poster assets/img/robotwin-<id>.webp (written by the media build). */
  robotwin: [
    {id: "00", task: "adjust_bottle", title: "Lift a bottle upright"},
    {id: "01", task: "beat_block_hammer", title: "Hammer the block"},
    {id: "02", task: "blocks_ranking_rgb", title: "Rank blocks by color"},
    {id: "03", task: "blocks_ranking_size", title: "Rank blocks by size"},
    {id: "04", task: "click_alarmclock", title: "Press the alarm clock button"},
    {id: "05", task: "click_bell", title: "Tap the bell"},
    {id: "06", task: "dump_bin_bigbin", title: "Empty the small bin into the big bin"},
    {id: "07", task: "grab_roller", title: "Grab the roller with both arms"},
    {id: "08", task: "handover_block", title: "Hand over the block"},
    {id: "09", task: "handover_mic", title: "Hand over the microphone"},
    {id: "10", task: "hanging_mug", title: "Hang the mug on the rack"},
    {id: "11", task: "lift_pot", title: "Lift the pot with both arms"},
    {id: "12", task: "move_can_pot", title: "Move the can next to the pot"},
    {id: "13", task: "move_pillbottle_pad", title: "Move the pill bottle onto the pad"},
    {id: "14", task: "move_playingcard_away", title: "Move the playing cards away"},
    {id: "15", task: "move_stapler_pad", title: "Move the stapler onto the mat"},
    {id: "16", task: "open_laptop", title: "Open the laptop"},
    {id: "17", task: "open_microwave", title: "Open the microwave"},
    {id: "18", task: "pick_diverse_bottles", title: "Pick up two different bottles"},
    {id: "19", task: "pick_dual_bottles", title: "Pick up two bottles"},
    {id: "20", task: "place_a2b_left", title: "Place one object left of another"},
    {id: "21", task: "place_a2b_right", title: "Place one object right of another"},
    {id: "22", task: "place_bread_basket", title: "Put the bread in the basket"},
    {id: "23", task: "place_bread_skillet", title: "Put the bread in the skillet"},
    {id: "24", task: "place_burger_fries", title: "Put the burger and fries on the tray"},
    {id: "25", task: "place_can_basket", title: "Put the can in the basket and lift it"},
    {id: "26", task: "place_cans_plasticbox", title: "Put the cans in the plastic box"},
    {id: "27", task: "place_container_plate", title: "Place the container on the plate"},
    {id: "28", task: "place_dual_shoes", title: "Put two shoes in the shoebox"},
    {id: "29", task: "place_empty_cup", title: "Place the cup on the coaster"},
    {id: "30", task: "place_fan", title: "Place the fan on the mat"},
    {id: "31", task: "place_mouse_pad", title: "Place the mouse on the mat"},
    {id: "32", task: "place_object_basket", title: "Put an object in the basket"},
    {id: "33", task: "place_object_scale", title: "Place an object on the scale"},
    {id: "34", task: "place_object_stand", title: "Place an object on the stand"},
    {id: "35", task: "place_phone_stand", title: "Put the phone on the stand"},
    {id: "36", task: "place_shoe", title: "Place the shoe on the mat"},
    {id: "37", task: "press_stapler", title: "Press the stapler"},
    {id: "38", task: "put_bottles_dustbin", title: "Put the bottles in the dustbin"},
    {id: "39", task: "put_object_cabinet", title: "Put an object in the drawer"},
    {id: "40", task: "rotate_qrcode", title: "Turn the QR sign to face the robot"},
    {id: "41", task: "scan_object", title: "Scan the object"},
    {id: "42", task: "shake_bottle", title: "Shake the bottle"},
    {id: "43", task: "shake_bottle_horizontally", title: "Shake the bottle sideways"},
    {id: "44", task: "stack_blocks_three", title: "Stack three blocks"},
    {id: "45", task: "stack_blocks_two", title: "Stack two blocks"},
    {id: "46", task: "stack_bowls_three", title: "Stack three bowls"},
    {id: "47", task: "stack_bowls_two", title: "Stack two bowls"},
    {id: "48", task: "stamp_seal", title: "Stamp the seal on the mat"},
    {id: "49", task: "turn_switch", title: "Flip the switch"}
  ]
};
