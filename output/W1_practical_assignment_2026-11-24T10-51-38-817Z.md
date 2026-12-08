# Switch on, move by hand, and save positions – 120 minutes

**Objective**
You can switch the Doosan M1013 on and off safely, move each joint J1–J6 and along X, Y, Z, and save a waypoint by hand guiding.

**Materials**
Doosan M1013 with Dr. Dart, teach pendant, pointer pin, table with mark, emergency stop button.

**PPE**
No loose clothing. Long hair must be tied back.

---

## Part 1: Switch on safely – 20 minutes

### Worked example (teacher does once)
1. Teacher visually inspects the workspace and clears it.
2. Teacher switches on controller power.
3. Teacher waits until the teach pendant has booted.
4. Teacher releases the emergency stop if it is pressed.
5. Teacher tests the emergency stop button.
6. Teacher presses Servo On and confirms the arm holds its position.

Check: the teach pendant shows “Servo On” and the arm does not sag.

### Your turn
1. Visually inspect the workspace and clear it.
   Note: What did you check? ______
   Check: nothing is inside the reach of the arm.
   Common mistake: forgetting to check under the table.

2. Switch on controller power.
   Check: the teach pendant screen lights up.

3. Wait until the teach pendant has fully booted.
   Check: the home screen appears.

4. Release the emergency stop if it is pressed.
   Check: the red button pops out.

5. Test the emergency stop button.
   Check: pressing the button cuts drive power and halts all motion.

6. Press Servo On.
   Check: the arm holds its position without sagging.

[SAFETY]
Never press Servo On if anyone is still inside the workspace.
Never press Servo On if the emergency stop button has not been tested.

---
## Part 2: Move each joint J1–J6 – 30 minutes

### Worked example (teacher does once)
Teacher uses joint jogging to move J1 left and right, J2 up and down, J3 to bend the elbow, and J4–J6 to tilt and spin the wrist.

Check: each joint moves only while the button is held.

### Your turn
Use joint jogging on the teach pendant.

1. Move J1 (base) left and right.
   Note: Which button pair moves J1? ______
   Check: the whole arm turns around the vertical axis.
   Common mistake: pressing the wrong axis and moving J2 instead.

2. Move J2 (shoulder) forward and backward.
   Note: How far can J2 go? ______
   Check: the lower arm moves up and down.

3. Move J3 (elbow) to bend and straighten.
   Check: the forearm moves.

4. Move J4, J5, J6 (wrist) to tilt and spin the tool.
   Check: the tool flange changes angle and rotation.

[TIP]
Use small steps. If the arm is stuck, joint jogging is the safest way to free it.

[VERIFIED_ASSET: foto_doosan_m1013_assen_J1_J6 | Caption: The six joints J1 to J6 and their directions]

---
## Part 3: Move along X, Y, Z – 20 minutes

### Worked example (teacher does once)
Teacher uses Cartesian jogging to move the TCP straight forward (X), sideways (Y), and up/down (Z).

Check: the TCP moves in a straight line.

### Your turn
Use Cartesian jogging on the teach pendant.

1. Move the TCP forward and backward along X.
   Note: Which direction is +X? ______
   Check: the tool tip moves straight toward and away from you.

2. Move the TCP left and right along Y.
   Check: the tool tip moves straight sideways.

3. Move the TCP up and down along Z.
   Check: the tool tip moves straight up and down.

Common mistake: moving too fast and hitting the table.

---
## Part 4: Hand guide to a table mark – 30 minutes

### Worked example (teacher does once)
Teacher holds the enabling switch, pushes the arm by hand to the table mark, and saves the position as “Table_Mark”.

Check: the saved waypoint appears in the list.

### Your turn
1. Hold the enabling switch on the teach pendant.
   Check: the enabling switch light is on.

2. Push the arm by hand to the table mark.
   Note: How does the arm feel when you push it? ______
   Check: the arm moves smoothly with light force.

3. Save the position as “My_Mark”.
   Check: the waypoint is in the waypoint list.

[SAFETY]
Always keep a hand near the emergency stop when hand guiding.

Common mistake: forgetting to hold the enabling switch.

---
## Part 5: Save waypoints with a pointer pin – 20 minutes

1. Mount the pointer pin in the flange.
   Check: the pin is tight.

2. Hand guide the TCP to touch a point on the table.
   Note: What is the name of the point you saved? ______

3. Save the waypoint as “Pointer_Touch”.
   Check: the waypoint is saved.

4. Jog the arm away and then back to “Pointer_Touch”.
   Check: the pin touches the same spot.

Common mistake: saving while the arm is still moving.

---
## Checkpoint table

| Criterion | Achieved | Partly | Not achieved |
|---|---|---|---|
| Workspace cleared before power on |  |  |  |
| Emergency stop tested before Servo On |  |  |  |
| Servo On works, arm holds position |  |  |  |
| Each joint J1–J6 moves correctly |  |  |  |
| TCP moves straight along X, Y, Z |  |  |  |
| Hand guiding to table mark and save |  |  |  |
| Pointer pin touches saved point |  |  |  |

---
## Word list

| English term | Dutch | Meaning in simple words |
|---|---|---|
| cobot | cobot | a robot that works safely next to people |
| TCP | TCP | the exact tip of the tool (Tool Center Point) |
| joint | gewricht | a rotating part of the arm (J1 to J6) |
| X, Y, Z | X, Y, Z | the three straight directions in space |
| Servo On | Servo On | turn on the motors so the arm can move |
| hand guiding | handmatig verplaatsen | moving the arm by hand with the enabling switch |
| waypoint | wegpunt | a saved position the robot can return to |
| joint jogging | gewrichtsbediening | moving one joint at a time with buttons |
| Cartesian jogging | cartesiaanse bediening | moving the TCP straight along X, Y or Z |

---DOCENT---

### Intent
Students learn the absolute basics: safe power on/off, manual movement, and saving positions. This forms the foundation for all later motion and programming.

### Coaching points
- Emphasize the workspace check and emergency stop test every time before Servo On.
- Show the difference between joint jogging (curved path) and Cartesian jogging (straight line).
- Remind students to keep the enabling switch pressed during hand guiding.

### Expected mistakes
- Forgetting to release the emergency stop before Servo On.
- Forgetting to test the emergency stop before Servo On.
- Pressing the wrong button pair and moving the wrong joint.
- Trying to hand guide without the enabling switch.
- Saving a waypoint while the arm is still drifting.

### Safety limits
- Maximum force limit in SMEOT setup is capped at 25 N. The arm stops at a light push.
- Virtual safety zone “Werkruimte” is active. The arm stops if it leaves this zone.
- Always keep a hand near the emergency stop during hand guiding.

### Answer key
- Workspace check: clear floor, no people, no tools inside reach.
- J1 buttons: left/right pair on joint jogging.
- +X: forward from the robot base.
- Enabling switch feel: light resistance, arm moves smoothly.
- Pointer pin: must touch the same spot when returning to the saved waypoint.

### Timings and early finishers
- Part 1: 20 min. If early, repeat the steps once more.
- Part 2: 30 min. If early, try to move the arm into a “candle” shape: J2 up, J3 bent, J4–J6 straight.
- Part 3: 20 min. If early, move the TCP in a small square on the table.
- Part 4: 30 min. If early, save two more marks on different spots.
- Part 5: 20 min. If early, try to touch the same point from two different arm postures.

### Assets needed
- [VERIFIED_ASSET: foto_doosan_m1013_assen_J1_J6 | Caption: The six joints J1 to J6 and their directions]