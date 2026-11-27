// RIFT RAGE - Universal 22mm Base Champion Monolith (FDM Support-Free)
// Features a top press-fit 18.4mm socket for swappable custom Faction Emblem Discs!

$fn = 64;

base_d         = 22.0;  // Universal base diameter (fits all Buff & Curse rings!)
base_h         = 8.0;   // Holds up to 2 stacked rings
emblem_slot_d  = 18.4;  // Fits 18.0mm faction_emblem_disc.stl with 0.2mm radial clearance
emblem_depth   = 2.2;

module universal_base() {
    difference() {
        union() {
            cylinder(h = 0.5, d1 = base_d - 1.0, d2 = base_d);
            translate([0, 0, 0.5])
                cylinder(h = base_h - 1.1, d = base_d);
            translate([0, 0, base_h - 0.6])
                cylinder(h = 0.6, d1 = base_d, d2 = base_d - 1.2);
        }
        translate([0, 0, 3.8])
            rotate_extrude()
                translate([base_d/2, 0, 0])
                    polygon([[0.1, -0.35], [-0.35, 0], [0.1, 0.35]]);
    }
}

module champion_body() {
    difference() {
        union() {
            // Heavy hexagonal riser above universal base
            translate([0, 0, base_h])
                cylinder(h = 5.0, d1 = 20.0, d2 = 16.0, $fn = 6);
            // Tall monolithic torso
            translate([0, 0, base_h + 5.0])
                cylinder(h = 14.0, d1 = 16.0, d2 = 14.5, $fn = 6);
            // 3 armored vertical fins (45 deg safe ramps top and bottom)
            for (a = [0, 120, 240]) {
                rotate([0, 0, a])
                    translate([0, 0, base_h + 2.0])
                        hull() {
                            translate([7.5, 0, 3.0]) cube([3.0, 2.8, 12.0], center = true);
                            translate([6.0, 0, 9.0]) cube([3.0, 2.8, 18.0], center = true);
                        }
            }
            // Flared crown cradle (45 deg overhang safe: 14.5 -> 23.0 over 5mm height)
            translate([0, 0, base_h + 19.0])
                cylinder(h = 5.0, d1 = 14.5, d2 = 23.2, $fn = 64);
            // Crown bezel rim
            translate([0, 0, base_h + 24.0])
                cylinder(h = 4.0, d = 23.2, $fn = 64);
        }

        // Top circular socket for 18mm custom Faction Emblem Disc
        translate([0, 0, base_h + 28.0 - emblem_depth])
            cylinder(h = emblem_depth + 0.5, d = emblem_slot_d, $fn = 64);

        // Small rear pry-notch so friends can easily swap emblem discs
        translate([-10.5, 0, base_h + 27.2])
            cube([5.0, 4.5, 2.2], center = true);
    }
}

union() {
    universal_base();
    champion_body();
}
