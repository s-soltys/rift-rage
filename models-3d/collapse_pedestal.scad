// RIFT RAGE - Sector Collapse Tower Pedestal (FDM Support-Free)
// Place 1 pedestal on each active Sector Card. Stack Collapse Rings on top until Breakpoint!

$fn = 64;

hex_d       = 36.0;  // Outer circumdiameter of hexagonal base (~31mm flat-to-flat)
base_h      = 5.0;
boss_d      = 17.8;  // Male alignment boss (mates with 18.4mm female socket in Collapse Ring)
boss_h      = 3.0;
center_hole = 10.0;  // Filament saver + optional finger-lift hole

difference() {
    union() {
        // Chamfered hex foot
        cylinder(h = 0.6, d1 = hex_d - 1.2, d2 = hex_d, $fn = 6);
        translate([0, 0, 0.6])
            cylinder(h = base_h - 1.2, d = hex_d, $fn = 6);
        translate([0, 0, base_h - 0.6])
            cylinder(h = 0.6, d1 = hex_d, d2 = hex_d - 1.6, $fn = 6);

        // Self-centering tapered male boss
        translate([0, 0, base_h])
            cylinder(h = boss_h - 0.8, d = boss_d);
        translate([0, 0, base_h + boss_h - 0.8])
            cylinder(h = 0.8, d1 = boss_d, d2 = boss_d - 1.6);
    }

    // Hollow center bore
    translate([0, 0, -0.5])
        cylinder(h = base_h + boss_h + 1.0, d = center_hole);
}
