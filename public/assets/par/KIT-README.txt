RELAY ZERO — OPEN DECK PARALLAX KIT

Use the far, mid and near images in back-to-front order, behind your
foreground terrain. Transfer Span and Crane Well share the same distant
background. They have different truss and supporting-column placements.

Each layer canvas is 2048 x 1024. Start layers at a shared origin and use
your own parallax camera code. The demo uses horizontal factors of 0.13,
0.34 and 0.61, with the playable terrain at 1.0. These are adjustable.
Repeat on X by 2048 pixels. The Y axis is designed to pan within the
1024 pixel height, rather than loop, so use room-height bounds.

The midground and near PNGs have actual alpha behind their beams.
For another layout, use the standalone truss and three supports from props/.
The foreground terrain in the preview is from the Pressure Transfer kit.
