# Week 1: Safe Start and Manual Control

- **Learning objective:** You can safely start the cobot, control it using joint jogging and Cartesian jogging, and guide the arm by hand to a target point.

[VERIFIED_ASSET: foto_doosan_m1013_assen_J1_J6 | Caption: The six joints (J1 through J6) and the TCP of the cobot.]

## Action steps for manual control

1. Inspect the workspace visually and make sure the area is completely clear.
2. Switch on controller power and wait until the teach pendant has fully booted.
3. Release and verify the emergency stop button if it is engaged.
4. Activate motor power via the Servo On button.
5. Select joint jogging mode on the teach pendant.
6. Press and hold the plus and minus buttons for joints J1 through J6 one by one to observe each movement.
7. Switch to Cartesian jogging mode on the teach pendant.
8. Jog the Tool Center Point (TCP) along the X, Y, and Z axes.
9. Hold down the enabling button and use hand guiding to push the robot arm to a marked position on the table.
10. Save the current position as a waypoint on the teach pendant.

> [!TIP] Use joint jogging when the robot arm is in an awkward or fully extended posture, because it is the safest way to recover the arm.

> [!SAFETY] Never abruptly power down the cobot by pulling the plug while the system is running. Shutdown always takes place in a controlled sequence via the home position, disabling motor power, and following the standard shutdown procedure on the teach pendant.

---DOCENT---

- **Pedagogical intent:** Introduce students to physical safety rules, basic kinematics, and hands-on manual control without overwhelming them with programming logic yet.
- **Coaching points:** Ensure students understand why joint jogging is safer for awkward postures. Watch closely during hand guiding so students do not slam the arm into the table.
- **Anticipated shop-floor mistakes:** Students forget to release the emergency stop, panic when the robot triggers a Protective Stop, or try to jog in Cartesian mode near singularities.
- **Safety limits:** Remind students that the force and speed limits are active. Keep fingers clear of pinch points between the links.
- **Answer key:** Not applicable for this open discovery sheet. Check that each student successfully completes the startup, joint jogging, Cartesian jogging, and hand guiding steps under supervision.