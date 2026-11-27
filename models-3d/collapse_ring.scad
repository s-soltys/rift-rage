// RIFT RAGE - Interlocking Stackable Collapse Ring (FDM Support-Free)
// Each ring adds +8.0mm height to a Sector's Collapse Tower.
// Print ~24 in translucent orange, neon red, or toxic green!

$fn = 64;

hex_d       = 31.0;  // Outer hexagonal circumdiameter
ring_h      = 8.0;   // Visible stack height per ring
boss_d      = 17.8;  // Top male alignment boss
boss_h      = 2.6;
socket_d    = 18.4;  // Bottom female recess (+0.3mm radial clearance)
socket_h    = 3.1;
center_hole = 10.0;

difference() {
    union() {
        // Main hexagonal stack block with crisp top/bottom bevels
        cylinder(h = 0.6, d1 = hex_d - 1.2, d2 = hex_d, $fn = 6);
        translate([0, 0, 0.6])
            cylinder(h = ring_h - 1.2, d = hex_d, $fn = 6);
        translate([0, 0, ring_h - 0.6])
            cylinder(h = 0.6, d1 = hex_d, d2 = hex_d - 1.4, $fn = 6);

        // Top interlocking boss (allows infinite stable stacking!)
        translate([0, 0, ring_h])
            cylinder(h = boss_h - 0.8, d = boss_d);
        translate([0, 0, ring_h + boss_h - 0.8])
            cylinder(h = 0.8, d1 = boss_d, d2 = boss_d - 1.6);
    }

    // Bottom female alignment recess (45 deg top cone so it prints with ZERO supports!)
    translate([0, 0, -0.1])
        cylinder(h = socket_h, d = socket_d);
    translate([0, 0, socket_h - 0.1])
        cylinder(h = (socket_d - center_hole) / 2, d1 = socket_d, d2 = center_hole);

    // Center weight-saving through-hole
    translate([0, 0, -0.5])
        cylinder(h = ring_h + boss_h + 1.5, d = center_hole);

    // Recessed exterior hazard groove around mid-height (reads clearly when stacked!)
    translate([0, 0, ring_h / 2])
        rotate_extrude($fn = 6)
            translate([hex_d / 2, 0, 0])
                polygon([[0.2, -1.1], [-1.0, 0], [0.2, 1.1]]);
}
