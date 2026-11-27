// RIFT RAGE - Armored Chevron Snap-On Buff Ring (+2 Power / Upgrade)
// Distinct flat-shield silhouette so it is instantly distinguishable from Curse Rings even in low light.

$fn = 72;

base_d     = 22.0;
clearance  = 0.35;
inner_d    = base_d + clearance;
wall       = 2.4;
outer_d    = inner_d + 2 * wall;
ring_h     = 3.6;
arc_deg    = 230;
lug_cnt    = 5;

module c_ring_body() {
    start_a = (360 - arc_deg) / 2;
    difference() {
        cylinder(h = ring_h, d = outer_d);
        translate([0, 0, -0.2])
            cylinder(h = ring_h + 0.4, d = inner_d);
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
    for (s = [-1, 1]) {
        a = s * start_a;
        r_mid = (inner_d + outer_d) / 4;
        translate([r_mid * cos(a), r_mid * sin(a), 0])
            cylinder(h = ring_h, d = wall);
    }
}

module armor_lugs() {
    start_a = (360 - arc_deg) / 2 + 22;
    end_a   = 360 - start_a;
    step    = (end_a - start_a) / (lug_cnt - 1);
    r_base  = outer_d / 2 - 0.5;

    for (i = [0 : lug_cnt - 1]) {
        a = start_a + i * step;
        rotate([0, 0, a])
            translate([r_base, 0, 0])
                linear_extrude(height = ring_h)
                    polygon([
                        [0, -2.5],
                        [2.2, -1.7],
                        [2.2,  1.7],
                        [0,  2.5]
                    ]);
    }
}

union() {
    c_ring_body();
    armor_lugs();
}
