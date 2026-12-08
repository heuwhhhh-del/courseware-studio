## 1.4 Interchangeable Machine Sub-Module A: Doosan M1013 & Dr. Dart Platform (SMEOT Setup)
This sub-module contains the verified machine specifications for the current educational setup using the Doosan Robotics M1013 and the Dr. Dart Platform (manual version 3.5.0). The Doosan M1013 is a six-axis collaborative robot from the M-series, equipped with six integrated torque sensors (one in every joint), providing high collision sensitivity and accurate force control.

| Specification | Doosan M1013 Value |
|---|---|
| Number of axes / degrees of freedom | 6 axes, equipped with 6 integrated torque sensors |
| Maximum payload | 10 kg |
| Maximum reach | 1,300 mm (1.3 m) |
| Repeatability (ISO 9283) | ±0.05 mm |
| Maximum TCP speed | 1.0 m/s |
| Robot arm weight | 33 kg |
| Ingress protection rating | IP54 |
| Working range and max. speed J1 & J2 | ±360° / 120°/s |
| Working range and max. speed J3 | ±160° / 180°/s |
| Working range and max. speed J4, J5 & J6 | ±360° / 225°/s |
| Tool / Flange I/O | 6 digital inputs, 6 digital outputs (24V DC power, max. 3 A) |
| Controller I/O | 16 digital inputs, 16 digital outputs (plus analog I/O channels) |
| Direct on-arm control | Cockpit module on the wrist for hand guiding and direct waypoint saving |

Control and programming take place via the Dr. Dart Platform on the teach pendant. Visual block programming is carried out in Task Builder (Task Editor), while textual scripting is written in Task Writer using DRL (Doosan Robot Language), a programming language whose syntax closely mirrors Python. For configuring tools, the platform provides Tool Settings (including Smart Setup for automated weight and Center of Gravity measurement). To test and diagnose external sensors and push buttons, Dr. Dart includes a live I/O monitor (signal log) allowing both Controller I/O and Flange I/O to be inspected in real time.

The mandatory startup procedure for the Doosan M1013 always follows five fixed steps: first visually inspect and clear the surrounding area; next switch on controller power; wait until the teach pendant has fully booted; release and verify the emergency stop if engaged; and finally activate motor power via the Servo On button. During shutdown, the running task is stopped first, the robot is moved to its Home position, Servo Off is switched, the operating system is shut down via the teach pendant menu, and only then is the controller powered off.

### Local configuration: SMEOT Hengelo (use only when the SMEOT context is active)
Within the specific workshop setup at SMEOT in Hengelo, three local configuration details apply that the AI system may include only when the SMEOT context is active. The Doosan M1013 is fitted with an electric OnRobot two-finger gripper (RG2/RG6 series). Three physical push buttons—red, blue, and white—are wired to the controller at the workstation and can be freely assigned in student tasks. To protect novice students, the force limit in the safety settings is capped at 25 N so the arm stops at a light push, and a virtual safety zone is configured under the name "Werkruimte".

Additional SMEOT facts (project decisions, Nov 2026 — verify before use):
- An external I/O box is planned: 5 digital inputs, 3 digital outputs, 1 analog input, 1 analog output, wired directly to the Doosan controller (no external PLC). An indicator lamp on an output is therefore possible. [REVIEW: confirm box is installed]
- Controller type assumed CS-11P. [REVIEW: not yet verified on the sticker]
- Workstation props: 8-sided plate with foam balls, turntables with trays and clips, ball tower, pen tool, aluminium blocks, Festo roller limit switch.
