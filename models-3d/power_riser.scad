// RIFT RAGE v2.0 - Zero-Clip Gravity-Drop Gold Power Riser (+2 Power Buff)
// No clipping! Simply drop any 22mm Grunt or Champion gently into the loose 23.2mm saucer pocket.
// Raises the unit by +8mm in gleaming gold/cyan so buffed units stand out immediately.

$fn = 64;

outer_hex_d = 32.0;  // Wide stable hex base
riser_h     = 10.0;  // Total pedestal height
pocket_d    = 23.2;  // Loose +1.2mm gravity-drop fit for 22.0mm Grunt/Champion bases!
pocket_h    = 2.4;   // Shallow lip keeps unit centered without ANY friction or clipping

difference() {
    union() {
        // Chamfered wide hex base
        cylinder(h = 0.8, d1 = outer_hex_d - 1.6, d2 = outer_hex_d, $fn = 6);
        translate([0, 0, 0.8])
            cylinder(h = riser_h - 1.6, d1 = outer_hex_d, d2 = outer_hex_d - 2.0, $fn = 6);
        translate([0, 0, riser_h - 0.8])
            cylinder(h = 0.8, d1 = outer_hex_d - 2.0, d2 = outer_hex_d - 3.4, $fn = 6);
    }

    // Loose gravity-drop circular pocket on top (chamfered rim for effortless placement)
    translate([0, 0, riser_h - pocket_h])
        cylinder(h = pocket_h + 0.2, d = pocket_d);
    translate([0, 0, riser_h - 0.9])
        cylinder(h = 1.0, d1 = pocket_d, d2 = pocket_d + 1.8);

    // Subtle decorative side chevron notches
    for (a = [30 : 60 : 330]) {
        rotate([0, 0, a])
            translate([outer_hex_d / 2 - 1.4, 0, riser_h / 2 - 0.5])
                rotate([0, 90, 0])
                    cylinder(h = 3.0, d = 3.0, $fn = 4);
    }
}
