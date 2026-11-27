// RIFT RAGE - Spiky Snap-On Curse Ring (Negative Interaction!)
// Clips horizontally onto any universal 22.0mm Grunt or Champion base.
// Tune `clearance` (default 0.35mm) if your printer runs tight or loose.

$fn = 72;

base_d     = 22.0;
clearance  = 0.35;  // Increase to 0.50 if too tight, decrease to 0.20 if loose
inner_d    = base_d + clearance;
wall       = 2.3;
outer_d    = inner_d + 2 * wall;
ring_h     = 3.6;
arc_deg    = 230;   // 230 deg wrap locks firmly (>180) while flexing cleanly in PLA
spike_cnt  = 7;
spike_len  = 3.8;

module c_ring_body() {
    start_a = (360 - arc_deg) / 2;
    difference() {
        cylinder(h = ring_h, d = outer_d);
        translate([0, 0, -0.2])
            cylinder(h = ring_h + 0.4, d = inner_d);
        // Cut the 130-degree side-entry opening facing +X
        translate([0, 0, -0.2])
            linear_extrude(height = ring_h + 0.4)
                polygon([
                    [0, 0],
                    [outer_d * cos(-start_a), outer_d * sin(-start_a)],
                    [outer_d * 1.5, -outer_d],
                    [outer_d * 1.5,  outer_d],
                    [outer_d * cos(start_a),  outer_d * sin(start_a)]
                ]);
    }
    // Rounded lead-in beads at both C-clip tips for smooth snap-on
    for (s = [-1, 1]) {
        a = s * start_a;
        r_mid = (inner_d + outer_d) / 4;
        translate([r_mid * cos(a), r_mid * sin(a), 0])
            cylinder(h = ring_h, d = wall);
    }
}

module curse_spikes() {
    start_a = (360 - arc_deg) / 2 + 16;
    end_a   = 360 - start_a;
    step    = (end_a - start_a) / (spike_cnt - 1);
    r_base  = outer_d / 2 - 0.6;

    for (i = [0 : spike_cnt - 1]) {
        a = start_a + i * step;
        rotate([0, 0, a])
            translate([r_base, 0, 0])
                linear_extrude(height = ring_h)
                    polygon([
                        [0, -1.9],
                        [spike_len, 0],
                        [0,  1.9]
                    ]);
    }
}

union() {
    c_ring_body();
    curse_spikes();
}
