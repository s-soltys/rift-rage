// RIFT RAGE v2.0 - Zero-Clip Spiky Curse Mine Token (FDM Support-Free)
// Toss physically onto an opponent's Faction Board (-2 Glory at End of Era!).
// Zero clipping onto miniatures! Print ~10 in Toxic Red / Black / Purple.

$fn = 48;

body_d    = 22.0;
body_h    = 6.5;
spike_len = 4.5;

union() {
    // Low chamfered mine chassis
    cylinder(h = 0.6, d1 = body_d - 1.2, d2 = body_d, $fn = 6);
    translate([0, 0, 0.6])
        cylinder(h = body_h - 1.8, d = body_d, $fn = 6);
    translate([0, 0, body_h - 1.2])
        cylinder(h = 1.2, d1 = body_d, d2 = body_d - 3.0, $fn = 6);

    // Central detonator dome (embedded 0.3mm for watertight manifold)
    translate([0, 0, body_h - 0.3])
        cylinder(h = 3.2, d1 = 11.5, d2 = 6.0, $fn = 24);
    translate([0, 0, body_h + 2.6])
        cylinder(h = 1.2, d1 = 6.0, d2 = 2.0, $fn = 24);

    // 6 perimeter naval-mine spikes (flat bottom -> prints with ZERO supports!)
    for (a = [0 : 60 : 300]) {
        rotate([0, 0, a])
            translate([body_d / 2 - 2.0, 0, 0])
                linear_extrude(height = body_h - 1.2)
                    polygon([[0, -2.4], [spike_len, 0], [0, 2.4]]);
    }
}
