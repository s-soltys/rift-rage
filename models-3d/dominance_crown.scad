// RIFT RAGE v2.0 - Drop-On Sector Dominance Crown (FDM Support-Free)
// Print 2-3 per player in their faction color. Rests loosely on top of any Collapse Tower
// (fits the standard 17.8mm male boss) to mark who currently leads Power in that Sector!

$fn = 64;

outer_d     = 26.0;
base_h      = 4.5;
spire_h     = 8.5;
socket_d    = 18.8;  // Extra-loose +1.0mm clearance so it lifts off with zero tug!
socket_h    = 3.2;

difference() {
    union() {
        // Crown ring band
        cylinder(h = base_h, d = outer_d);
        // 6 bold tapered crown points around perimeter
        for (a = [0 : 60 : 300]) {
            rotate([0, 0, a])
                translate([outer_d / 2 - 2.2, 0, base_h - 0.4])
                    cylinder(h = spire_h, d1 = 4.6, d2 = 1.6, $fn = 4);
        }
    }

    // Hollow interior + loose drop-on alignment socket for Collapse Tower top boss
    translate([0, 0, -0.2])
        cylinder(h = base_h + 0.6, d = socket_d);
}
