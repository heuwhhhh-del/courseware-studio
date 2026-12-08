## 1.5 Progressive Practice Bank (Scaffolded Learning Assignments)
To give the AI system clear scaffolding when building learning paths and generating follow-up exercises, a verified progressive sequence of thirty-four practical assignments covers the full transition from basic operation to industrial integration.

The first phase focuses on safe familiarization and manual control: safely switching on and off, exploring each joint J1 through J6 individually, Cartesian jogging along X, Y, and Z, hand guiding the arm to a table mark, and saving individual waypoints with a pointer pin.

The second phase introduces motion principles: drawing a straight line with Move Line, tracing a square as a connected movement track, drawing a circle with Move Circle, combining fast Move Joint transfers with precise Move Line approaches, and smoothing motion with blending.

The third phase centers on gripping and repetitive production logic: single pick-and-place, moving parts to multiple drop-off locations with approach and retreat points, loops (Repeat) for ten cycles, stacking five blocks by offsetting the Z coordinate, filling a crate with twelve bottles in rows and columns across X and Y, and multi-layer palletizing.

The fourth phase deepens spatial reasoning and coordinate frames through challenging mechanical actions such as unscrewing a bottle cap (rotation via J6/Rz), pouring water from one cup into another (tilting via Rx/Ry), inserting a pin into an angled hole (Tool frame), working on a crookedly placed tray (User frame), and reaching behind an obstacle while managing singularity.

The fifth and highest phase covers integration, robustness, and craftsmanship: starting and pausing tasks via wired push buttons (Input and If), switching an indicator lamp (Output), sensor-triggered waiting (Wait), color sorting using a sensor or camera (If/Else), modular programming with grip and release subroutines, cleaning up and restructuring messy code, calibrating a heavy workpiece (payload), systematic troubleshooting after a stop, speed reduction via safety zones, full machine tending with handshaking, translating a task into textual code (DRL/Python), and executing a core task on a second cobot brand.

## 1.6 Protocol for Replacing the Machine Sub-Module
Whenever an educational institution replaces the Doosan M1013 with another cobot brand or model, only Section 1.4 is removed from Track 1 and replaced with a new machine sub-module following the same fixed structure. The replacement sub-module must contain at least the following verified parameters drawn from the official manufacturer manual: the exact model name and specification table (payload, reach, repeatability, joint speeds, IP rating, I/O counts, and supply voltage); the name of the control interface, programming language, and brand-specific terms for Move Joint, Move Line, Move Circle, Blending, Wait, and Subroutines; the exact startup, calibration (TCP/payload), and shutdown sequences; the location and operation of the live I/O monitor and fault logs; and the school's local workshop configuration (gripper type, available buttons/sensors, configured force limits, and virtual safety zone names).

=== END TRACK 1 ===
