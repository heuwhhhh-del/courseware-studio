# Positions and Motion Types

## One-Sentence Learning Objective
Learn to choose the correct motion type (Move Joint, Move Line, or Move Circle), set up the TCP for a pen tool, and apply blending to movement tracks.

[AI_IMAGE: Minimalist technical line drawing comparing a curved Move Joint path and a straight Move Line path between two waypoints, with blending on the corner.]

## Action Steps
1. Visually inspect and clear the surrounding area, switch on controller power, wait until the teach pendant has fully booted, release and verify the emergency stop if engaged, and activate motor power via the Servo On button.
   - Verification check: Confirm that the system is powered on and the emergency stop button is disengaged and functioning.
2. Mount the drawing pen securely to the tool flange and verify that the physical mounting is rigid.
   - Verification check: Check by hand that the pen cannot wobble or shift under load.
3. Configure the Tool Center Point (TCP) by measuring or entering the exact distance from the flange tip to the pen tip.
   - Verification check: Verify in the Tool Settings that the correct TCP values are active.
4. Select the Joint jogging mode to move individual joints away from awkward or stretched postures.
   - Verification check: Confirm that individual joints respond correctly to jogging buttons.
5. Create a new program and insert a Move Joint command to travel quickly to the start waypoint above your drawing surface.
   - Verification check: Observe the robot move safely along a curved path to the start waypoint.
6. Insert a Move Line command to move the tool in a straight line down to the starting point on the paper.
   - Verification check: Verify that the tool travels along an exact straight line to the target.
7. Insert a Move Circle command using a midpoint and an endpoint to trace a smooth curve.
   - Verification check: Check that the TCP follows the intended circular arc.
8. Adjust the blending radius on intermediate waypoints to let the cobot flow smoothly through corners without coming to a full stop.
   - Verification check: Observe that the robot rounds the intermediate corner without stopping.

> [!TIP]
> Disable blending (set radius to zero) on exact pick, place, or touch points where the robot must come to a complete stop before performing an action.

> [!SAFETY]
> Always test new movement programs at reduced speed with your hand hovering near the emergency stop button.

---DOCENT---

## Instructor Notes and Pedagogical Intent
- Time allocation: 40 minutes (10 minutes instruction, 30 minutes guided practice).
- Coaching points: Emphasize the difference between the curved, efficient path of Move Joint and the strict Cartesian path of Move Line. Show students why singularity happens when the arm becomes fully outstretched.
- Expected mistakes: Students often forget to set a zero blending radius on target contact points, resulting in rounded corners where sharp corners are required. Another common error is failing to update the TCP after changing the tool, which shifts all programmed waypoints in space.
- Safety limits: Ensure all students keep speed limits low during initial motion tests and verify that the emergency stop is fully functional.