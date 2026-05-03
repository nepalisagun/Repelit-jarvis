$fn = 64;

case_w = 92;
case_d = 72;
case_h = 26;
wall = 2.8;
base = 2.8;
standoff_d = 7.5;
standoff_h = 8.5;
pi_w = 85;
pi_d = 56;
pi_clearance = 3;
cam_mount_w = 34;
cam_mount_d = 26;
cam_plate_t = 3.2;
arm_w = 14;
arm_len = 18;
arm_h = 16;
screw_hole_d = 3.4;
slot_w = 6.2;
slot_h = 2.6;

module rounded_box(size=[10,10,10], r=2) {
  minkowski() {
    cube([size[0]-2*r, size[1]-2*r, size[2]-2*r], center=true);
    sphere(r=r);
  }
}

module pi_tray() {
  difference() {
    linear_extrude(height=base)
      offset(r=2)
      square([case_w, case_d], center=true);
    translate([0,0,-0.1])
      linear_extrude(height=base+0.2)
        offset(r=1)
        square([case_w-2*wall, case_d-2*wall], center=true);
  }
}

module pi_standoffs() {
  for (x = [-31, 31])
    for (y = [-23, 23])
      translate([x, y, base])
        difference() {
          cylinder(h=standoff_h, d=standoff_d);
          translate([0,0,-0.1]) cylinder(h=standoff_h+0.2, d=2.8);
        }
}

module camera_mount() {
  translate([0, case_d/2 - 10, base + 2])
    difference() {
      union() {
        translate([0, 0, cam_plate_t/2]) cube([cam_mount_w, cam_mount_d, cam_plate_t], center=true);
        translate([-(cam_mount_w/2 - 4), -4, -arm_h/2]) cube([arm_w, arm_len, arm_h], center=true);
        translate([(cam_mount_w/2 - 4), -4, -arm_h/2]) cube([arm_w, arm_len, arm_h], center=true);
      }
      translate([0, 0, -0.1]) cube([18, 12, cam_plate_t+0.2], center=true);
      translate([0, 8, -0.1]) cylinder(h=cam_plate_t+0.2, d=3.2);
      translate([0, -8, -0.1]) cylinder(h=cam_plate_t+0.2, d=3.2);
      for (sx = [-1,1])
        translate([sx * 7, -3, -0.1]) cylinder(h=cam_plate_t+0.2, d=2.4);
      for (sx = [-1,1])
        translate([sx * 12.5, -2, -arm_h - 0.1]) cylinder(h=arm_h+0.2, d=screw_hole_d);
    }
}

module cable_pass() {
  translate([0, -case_d/2 + 8, base + 8])
    rotate([90,0,0])
      linear_extrude(height=10)
        polygon(points=[[-4,0],[4,0],[2,slot_h],[ -2,slot_h]]);
}

difference() {
  union() {
    pi_tray();
    pi_standoffs();
    camera_mount();
  }
  translate([0,0,base + 7])
    cube([pi_w + 2*pi_clearance, pi_d + 2*pi_clearance, 20], center=true);
  translate([0, case_d/2 - 4, base + 2])
    cube([12, 12, 8], center=true);
  cable_pass();
}
