#!/usr/bin/env node
/**
 * Seeds a demo dataset through the running API: academic structure, users for
 * every role, courses, an ongoing semester registration, offered courses and
 * some enrollments. Run it once against an EMPTY demo database.
 *
 *   SUPER_ADMIN_PASSWORD=<password> npm run seed:demo
 *
 * Optional env vars:
 *   API_URL          default http://localhost:8000/api/v1
 *   SUPER_ADMIN_ID   default 0001
 *   DEMO_PASSWORD    password given to every demo user, default Demo@12345
 *   SEED_OUTPUT      path of a JSON file to write the created ids to
 */
import { writeFileSync } from "node:fs";

const API_URL = process.env.API_URL ?? "http://localhost:8000/api/v1";
const SUPER_ADMIN_ID = process.env.SUPER_ADMIN_ID ?? "0001";
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD;
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "Demo@12345";

if (!SUPER_ADMIN_PASSWORD) {
  console.error("Set SUPER_ADMIN_PASSWORD to the super admin's password.");
  process.exit(1);
}

async function api(method, path, token, body, multipart) {
  const headers = {};
  if (token) headers.authorization = token;
  let payload;
  if (multipart) {
    payload = new FormData();
    payload.append("data", JSON.stringify(body));
  } else if (body) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(API_URL + path, { method, headers, body: payload });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(
      `${method} ${path} -> ${res.status} ${JSON.stringify(json.message)} ${JSON.stringify(json.errorSources ?? "")}`
    );
  }
  return json.data;
}

const login = async (id, password) =>
  (await api("POST", "/auth/login", null, { id, password })).accessToken;

const one = (r) => (Array.isArray(r) ? r[0] : r);

const person = (first, middle, last, gender, blood = "O+") => ({
  name: { firstName: first, middleName: middle, lastName: last },
  gender,
  dateOfBirth: "2002-05-14",
  email: `${first}.${last}@example.com`.toLowerCase(),
  contactNo: "2025550100",
  emergencyContactNo: "2025550101",
  bloodGroup: blood,
  presentAddress: "214 Maple Street, Springfield, IL",
  permanentAddress: "88 Oak Avenue, Columbus, OH",
});

async function main() {
  const sa = await login(SUPER_ADMIN_ID, SUPER_ADMIN_PASSWORD);

  const existing = await api("GET", "/academic-semesters?limit=1", sa);
  if (existing.length > 0) {
    console.error("The database already has academic data. Run this against an empty demo database.");
    process.exit(1);
  }

  // academic structure
  const sems = {};
  for (const [name, code, startMonth, endMonth] of [
    ["Autumn", "01", "January", "May"],
    ["Summer", "02", "May", "August"],
    ["Fall", "03", "September", "December"],
  ]) {
    sems[name] = await api("POST", "/academic-semesters/create-academic-semester", sa, {
      name, year: "2026", code, startMonth, endMonth,
    });
  }

  const faculties = {};
  for (const name of ["Faculty of Engineering", "Faculty of Business", "Faculty of Science", "Faculty of Arts"]) {
    faculties[name] = await api("POST", "/academic-faculties/create-academic-faculty", sa, { name });
  }

  const departments = {};
  for (const [name, faculty] of [
    ["Computer Science and Engineering", "Faculty of Engineering"],
    ["Electrical and Electronic Engineering", "Faculty of Engineering"],
    ["Mechanical Engineering", "Faculty of Engineering"],
    ["Business Administration", "Faculty of Business"],
    ["Accounting", "Faculty of Business"],
    ["Physics", "Faculty of Science"],
    ["Mathematics", "Faculty of Science"],
    ["English Literature", "Faculty of Arts"],
  ]) {
    departments[name] = await api("POST", "/academic-departments/create-academic-department", sa, {
      name, academicFaculty: faculties[faculty]._id,
    });
  }
  const cse = departments["Computer Science and Engineering"];
  const engineering = faculties["Faculty of Engineering"];

  const create = (role, body) =>
    api("POST", `/users/create-${role}`, sa, { password: DEMO_PASSWORD, [role]: body }, true);

  // admins
  const admins = [];
  for (const [first, middle, last, gender] of [
    ["Emily", "R", "Carter", "female"],
    ["Michael", "J", "Brooks", "male"],
  ]) {
    admins.push(one(await create("admin", { ...person(first, middle, last, gender), designation: "Administrative Officer" })));
  }

  // faculty members
  const facultyMembers = [];
  for (const [first, middle, last, gender, department, designation] of [
    ["James", "A", "Wilson", "male", cse, "Professor"],
    ["Linda", "M", "Thompson", "female", cse, "Associate Professor"],
    ["Robert", "L", "Anderson", "male", departments["Physics"], "Associate Professor"],
    ["Patricia", "K", "Martinez", "female", departments["Business Administration"], "Lecturer"],
    ["David", "E", "Clark", "male", departments["Electrical and Electronic Engineering"], "Lecturer"],
    ["Susan", "B", "Lewis", "female", departments["Accounting"], "Assistant Professor"],
  ]) {
    facultyMembers.push(
      one(await create("faculty", { ...person(first, middle, last, gender, "B+"), designation, academicDepartment: department._id }))
    );
  }

  // students (the first one is the main demo student)
  const students = [];
  for (const [first, middle, last, gender, department] of [
    ["Ethan", "J", "Miller", "male", cse],
    ["Olivia", "G", "Davis", "female", cse],
    ["Noah", "T", "Williams", "male", cse],
    ["Emma", "L", "Johnson", "female", departments["Business Administration"]],
    ["Liam", "P", "Brown", "male", departments["Accounting"]],
    ["Sophia", "N", "Taylor", "female", departments["Physics"]],
    ["Mason", "D", "Moore", "male", departments["Electrical and Electronic Engineering"]],
    ["Ava", "C", "Jackson", "female", departments["Mathematics"]],
    ["Lucas", "H", "White", "male", departments["Mechanical Engineering"]],
    ["Isabella", "F", "Harris", "female", departments["English Literature"]],
  ]) {
    students.push(
      one(
        await create("student", {
          ...person(first, middle, last, gender),
          guardian: {
            fatherName: "Thomas " + last, fatherOccupation: "Engineer", fatherContactNo: "2025550110",
            motherName: "Karen " + last, motherOccupation: "Teacher", motherContactNo: "2025550111",
          },
          localGuardian: { name: "Daniel " + last, occupation: "Accountant", contactNo: "2025550112", address: "Springfield, IL" },
          admissionSemester: sems.Autumn._id,
          academicDepartment: department._id,
        })
      )
    );
  }

  // the create endpoints do not return _id, so read the faculty ids back from the list
  const facultyList = await api("GET", "/faculties?limit=100", sa);
  const facultyDocs = facultyMembers.map((m) => facultyList.find((f) => f.id === m.id));
  const [wilson, thompson, anderson, martinez] = facultyDocs;

  // courses
  const course = (title, prefix, code, credits, prerequisite) =>
    api("POST", "/courses/create-course", sa, {
      title, prefix, code, credits,
      ...(prerequisite ? { preRequisiteCourses: [{ course: prerequisite._id }] } : {}),
    });
  const cse101 = await course("Introduction to Programming", "CSE", 101, 3);
  const cse102 = await course("Data Structures", "CSE", 102, 3, cse101);
  const cse201 = await course("Database Systems", "CSE", 201, 3);
  const cse210 = await course("Algorithms", "CSE", 210, 3);
  const cse220 = await course("Operating Systems", "CSE", 220, 3);
  const mat101 = await course("Calculus I", "MAT", 101, 3);
  const mat102 = await course("Linear Algebra", "MAT", 102, 3);
  const phy101 = await course("Physics I", "PHY", 101, 3);
  const sta201 = await course("Probability and Statistics", "STA", 201, 3);
  const eng101 = await course("Technical Writing", "ENG", 101, 2);
  for (const c of [cse101, cse102, cse201, cse210, cse220, mat101, mat102, phy101, sta201, eng101]) {
    await api("PUT", `/courses/${c._id}/assign-faculties`, sa, { faculties: facultyDocs.slice(0, 4).map((f) => f._id) });
  }

  // semester registration and offered courses
  const now = Date.now();
  const registration = await api("POST", "/semester-registrations/create-semester-registration", sa, {
    academicSemester: sems.Autumn._id,
    status: "UPCOMING",
    startDate: new Date(now - 86400000).toISOString(),
    endDate: new Date(now + 90 * 86400000).toISOString(),
    minCredit: 3,
    maxCredit: 18,
  });
  const offer = (courseDoc, faculty, section, days, startTime, endTime) =>
    api("POST", "/offered-courses/create-offered-course", sa, {
      semesterRegistration: registration._id,
      academicFaculty: engineering._id,
      academicDepartment: cse._id,
      course: courseDoc._id,
      faculty: faculty._id,
      maxCapacity: 40, section, days, startTime, endTime,
    });
  await offer(cse101, wilson, 1, ["Sat", "Mon"], "09:00", "10:30");
  await offer(cse101, thompson, 2, ["Sun", "Tue"], "11:00", "12:30");
  await offer(cse102, thompson, 1, ["Wed", "Thu"], "11:00", "12:30");
  await offer(cse201, wilson, 1, ["Sun", "Wed"], "09:00", "10:30");
  await offer(cse210, wilson, 1, ["Tue", "Thu"], "09:00", "10:30");
  await offer(cse220, thompson, 1, ["Sat", "Mon"], "11:00", "12:30");
  await offer(mat101, anderson, 1, ["Sun", "Tue"], "13:00", "14:30");
  await offer(mat102, anderson, 1, ["Wed", "Thu"], "13:00", "14:30");
  await offer(phy101, anderson, 2, ["Sat", "Mon"], "13:00", "14:30");
  await offer(sta201, martinez, 1, ["Sun", "Tue"], "15:00", "16:30");
  await offer(eng101, martinez, 1, ["Sat", "Mon"], "15:00", "16:30");
  await offer(eng101, martinez, 2, ["Wed", "Fri"], "10:00", "11:30");
  await api("PATCH", `/semester-registrations/${registration._id}`, sa, { status: "ONGOING" });

  // enrollments
  const enroll = async (student, picks) => {
    const token = await login(student.id, DEMO_PASSWORD);
    const offered = await api("GET", "/offered-courses/my-offered-courses?limit=100", token);
    for (const [prefix, code, section] of picks) {
      const target = offered.find((o) => o.course.prefix === prefix && o.course.code === code && o.section === section);
      if (!target) throw new Error(`${prefix} ${code} section ${section} is not offered to ${student.id}`);
      await api("POST", "/enrolled-courses/create-enrolled-course", token, { offeredCourse: target._id });
    }
  };
  await enroll(students[0], [["CSE", 101, 1], ["MAT", 101, 1], ["PHY", 101, 2], ["STA", 201, 1], ["ENG", 101, 1]]);
  await enroll(students[1], [["CSE", 101, 2], ["MAT", 102, 1], ["CSE", 201, 1]]);
  await enroll(students[2], [["CSE", 220, 1]]);

  const out = {
    password: DEMO_PASSWORD,
    superAdmin: SUPER_ADMIN_ID,
    admins: admins.map((a) => a.id),
    faculty: facultyMembers.map((f) => f.id),
    students: students.map((s) => s.id),
  };
  if (process.env.SEED_OUTPUT) writeFileSync(process.env.SEED_OUTPUT, JSON.stringify(out, null, 2));

  console.log("\nDemo data created. Every demo user has the password:", DEMO_PASSWORD, "\n");
  console.table([
    { role: "Super admin", id: out.superAdmin, note: "password is SUPER_ADMIN_PASSWORD" },
    { role: "Admin", id: out.admins[0], note: "Emily R Carter" },
    { role: "Faculty", id: out.faculty[0], note: "James A Wilson" },
    { role: "Student", id: out.students[0], note: "Ethan J Miller, 5 enrolled courses" },
  ]);
}

main().catch((err) => {
  console.error("Seeding failed:", err.message);
  process.exit(1);
});
