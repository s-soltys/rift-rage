// RIFT RAGE - Tactile Rage / Energy Dial (Part 1: Numbered Wheel 0-9)
// Prints flat with zero supports. Optional filament color-swap at Z = 3.0mm makes numbers pop!

$fn = 72;

wheel_d     = 46.0;
wheel_h     = 3.0;
text_r      = 15.2;
text_h      = 0.8;
spacer_d    = 12.0;
spacer_h    = 1.2;   // Keeps top cover 0.4mm clear of raised numbers
post_d      = 7.9;   // Mates with 8.4mm bore in rage_dial_top.scad
lip_d       = 8.7;   // Snap retention lip
cover_h     = 2.4;   // Must match rage_dial_top.scad thickness

module knurled_wheel() {
    union() {
        cylinder(h = wheel_h, d = wheel_d - 1.2);
        // 30 thumb-grip knurl teeth around outer rim
        for (i = [0 : 29]) {
            rotate([0, 0, i * 12])
                translate([wheel_d / 2 - 0.8, 0, 0])
                    cylinder(h = wheel_h, d = 2.0, $fn = 12);
        }
    }
}

module dial_numbers() {
    for (i = [0 : 9]) {
        // Spinning wheel counter-clockwise counts DOWN (6 -> 5 -> 4...)
        rotate([0, 0, i * 36])
            translate([0, text_r, wheel_h - 0.2])
                linear_extrude(height = text_h + 0.2)
                    text(
                        str(i),
                        size = 6.2,
                        font = "Liberation Sans:style=Bold",
                        halign = "center",
                        valign = "center"
                    );
    }
}

module split_snap_post() {
    z0 = wheel_h;
    difference() {
        union() {
            // Bearing spacer boss
            translate([0, 0, z0])
                cylinder(h = spacer_h, d = spacer_d);
            // Shaft through top cover
            translate([0, 0, z0 + spacer_h])
                cylinder(h = cover_h + 0.3, d = post_d);
            // 45-degree tapered snap-retention lip (support-free!)
            translate([0, 0, z0 + spacer_h + cover_h + 0.2])
                cylinder(h = 0.6, d1 = post_d, d2 = lip_d);
            translate([0, 0, z0 + spacer_h + cover_h + 0.8])
                cylinder(h = 0.8, d1 = lip_d, d2 = post_d - 0.8);
        }
        // Center flex slot so the two snap jaws compress easily on assembly
        translate([0, 0, z0 + spacer_h + 2.6])
            cube([1.6, lip_d + 2.0, cover_h + 3.2], center = true);
    }
}

union() {
    knurled_wheel();
    dial_numbers();
    split_snap_post();
}
