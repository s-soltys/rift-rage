// RIFT RAGE v2.0 - Zero-Clip Spiky Hazard Tower Ring (FDM Support-Free)
// Stacks DIRECTLY onto any Sector's Collapse Tower (same interlocking interface as collapse_ring.scad).
// Counts as +1 Collapse Height AND poisons the Sector (+1 Bounty on kills, -1 Glory Rot to leader)!
// Print ~12 in Neon Red or Toxic Purple.

$fn = 64;

hex_d       = 31.0;  // Matches collapse_ring.scad
ring_h      = 8.0;
boss_d      = 17.8;
boss_h      = 2.6;
socket_d    = 18.4;
socket_h    = 3.1;
center_hole = 10.0;
spike_len   = 5.2;

difference() {
    union() {
        // Core interlocking hex body
        cylinder(h = 0.6, d1 = hex_d - 1.2, d2 = hex_d, $fn = 6);
        translate([0, 0, 0.6])
            cylinder(h = ring_h - 1.2, d = hex_d, $fn = 6);
        translate([0, 0, ring_h - 0.6])
            cylinder(h = 0.6, d1 = hex_d, d2 = hex_d - 1.4, $fn = 6);

        // 6 bold jagged hazard spikes radiating from each hex corner (zero supports!)
        for (a = [0 : 60 : 300]) {
            rotate([0, 0, a])
                translate([hex_d / 2 - 2.0, 0, 0])
                    linear_extrude(height = ring_h)
                        polygon([[0, -3.2], [spike_len, 0], [0, 3.2]]);
        }

        // Top interlocking male boss (allows regular OR hazard rings to keep stacking!)
        translate([0, 0, ring_h])
            cylinder(h = boss_h - 0.8, d = boss_d);
        translate([0, 0, ring_h + boss_h - 0.8])
            cylinder(h = 0.8, d1 = boss_d, d2 = boss_d - 1.6);
    }

    // Bottom female alignment socket (45-deg self-supporting ceiling)
    translate([0, 0, -0.1])
        cylinder(h = socket_h, d = socket_d);
    translate([0, 0, socket_h - 0.1])
        cylinder(h = (socket_d - center_hole) / 2, d1 = socket_d, d2 = center_hole);

    // Center through-hole
    translate([0, 0, -0.5])
        cylinder(h = ring_h + boss_h + 1.5, d = center_hole);
}
