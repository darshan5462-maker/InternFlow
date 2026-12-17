import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Internship from '../models/Internship.js';
import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import Offer from '../models/Offer.js';
import InternshipProgress from '../models/InternshipProgress.js';
import CompletionRecord from '../models/CompletionRecord.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { createSamplePdfFile } from './seedPdfHelper.js';

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const dateStrFromNow = (days) => daysFromNow(days).toISOString().slice(0, 10);

const seed = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB for seeding...');

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@internshiphub.edu';
    const adminPassword = process.env.ADMIN_PASSWORD;
    const studentPassword = process.env.SEED_STUDENT_PASSWORD;

    if (!adminPassword || !studentPassword) {
      console.error(
        'Missing ADMIN_PASSWORD or SEED_STUDENT_PASSWORD in environment.\n' +
          'Copy server/.env.example to server/.env and set secure passwords before seeding.'
      );
      process.exit(1);
    }

    await Promise.all([
      User.deleteMany({}),
      StudentProfile.deleteMany({}),
      Internship.deleteMany({}),
      Application.deleteMany({}),
      Interview.deleteMany({}),
      Offer.deleteMany({}),
      InternshipProgress.deleteMany({}),
      CompletionRecord.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({})
    ]);

    const salt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash(adminPassword, salt);
    const studentHash = await bcrypt.hash(studentPassword, salt);

    const admin = await User.create({
      name: process.env.ADMIN_NAME || 'Dr. Meera Kulkarni (Placement Admin)',
      email: adminEmail.toLowerCase(),
      passwordHash: adminHash,
      role: 'admin',
      isActive: true
    });

    const studentConfigs = [
      {
        name: 'Aarav Sharma',
        email: 'aarav.sharma@student.edu',
        dept: 'Computer Science',
        gradYear: 2026,
        cgpa: 8.9,
        location: 'Bengaluru, India',
        skills: ['React', 'Node.js', 'MongoDB', 'Express', 'TypeScript']
      },
      {
        name: 'Priya Nair',
        email: 'priya.nair@student.edu',
        dept: 'Information Technology',
        gradYear: 2026,
        cgpa: 9.2,
        location: 'Hyderabad, India',
        skills: ['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Pandas']
      },
      {
        name: 'Rohan Verma',
        email: 'rohan.verma@student.edu',
        dept: 'Computer Science',
        gradYear: 2026,
        cgpa: 8.4,
        location: 'Pune, India',
        skills: ['Java', 'Spring Boot', 'Docker', 'AWS', 'PostgreSQL']
      },
      {
        name: 'Ananya Iyer',
        email: 'ananya.iyer@student.edu',
        dept: 'Design & HCI',
        gradYear: 2027,
        cgpa: 8.7,
        location: 'Chennai, India',
        skills: ['Figma', 'UI/UX', 'React', 'Tailwind CSS', 'Prototyping']
      },
      {
        name: 'Kabir Mehta',
        email: 'kabir.mehta@student.edu',
        dept: 'Electronics & Communication',
        gradYear: 2026,
        cgpa: 8.1,
        location: 'Mumbai, India',
        skills: ['C++', 'Embedded C', 'IoT', 'MQTT', 'Python']
      },
      {
        name: 'Sneha Reddy',
        email: 'sneha.reddy@student.edu',
        dept: 'Computer Science',
        gradYear: 2026,
        cgpa: 9.4,
        location: 'Hyderabad, India',
        skills: ['React', 'Next.js', 'Node.js', 'GraphQL', 'MongoDB']
      },
      {
        name: 'Vikram Joshi',
        email: 'vikram.joshi@student.edu',
        dept: 'Information Technology',
        gradYear: 2027,
        cgpa: 7.9,
        location: 'Delhi NCR, India',
        skills: ['Cybersecurity', 'Linux', 'Network Security', 'Python', 'OWASP']
      },
      {
        name: 'Divya Krishnan',
        email: 'divya.krishnan@student.edu',
        dept: 'Data Science',
        gradYear: 2026,
        cgpa: 9.0,
        location: 'Bengaluru, India',
        skills: ['Python', 'Power BI', 'SQL', 'Tableau', 'Statistics']
      },
      {
        name: 'Arjun Patel',
        email: 'arjun.patel@student.edu',
        dept: 'Computer Science',
        gradYear: 2026,
        cgpa: 8.3,
        location: 'Ahmedabad, India',
        skills: ['Kubernetes', 'Docker', 'AWS', 'Terraform', 'CI/CD']
      },
      {
        name: 'Megha Deshmukh',
        email: 'megha.deshmukh@student.edu',
        dept: 'Information Technology',
        gradYear: 2027,
        cgpa: 8.6,
        location: 'Pune, India',
        skills: ['React Native', 'Flutter', 'JavaScript', 'Firebase', 'REST APIs']
      },
      {
        name: 'Siddharth Rao',
        email: 'siddharth.rao@student.edu',
        dept: 'Computer Science',
        gradYear: 2026,
        cgpa: 7.6,
        location: 'Bengaluru, India',
        skills: ['Node.js', 'MongoDB', 'JavaScript', 'Git', 'REST APIs']
      },
      {
        name: 'Neha Kapoor',
        email: 'neha.kapoor@student.edu',
        dept: 'Business & Analytics',
        gradYear: 2026,
        cgpa: 8.8,
        location: 'Gurugram, India',
        skills: ['Product Strategy', 'SQL', 'Figma', 'Analytics', 'Agile']
      }
    ];

    const students = [];
    for (let idx = 0; idx < studentConfigs.length; idx += 1) {
      const cfg = studentConfigs[idx];
      const user = await User.create({
        name: cfg.name,
        email: cfg.email,
        passwordHash: studentHash,
        role: 'student',
        isActive: true
      });

      const resumeAsset = await createSamplePdfFile(
        'resumes',
        `resume-${cfg.name.toLowerCase().replace(/\s+/g, '-')}.pdf`,
        [
          `CURRICULUM VITAE - ${cfg.name}`,
          `Email: ${cfg.email} | Location: ${cfg.location}`,
          `Education: B.Tech in ${cfg.dept} (Class of ${cfg.gradYear}) - CGPA: ${cfg.cgpa}`,
          `Technical Skills: ${cfg.skills.join(', ')}`,
          `Summary: Motivated engineering undergraduate seeking industry internship experience.`
        ]
      );

      const profile = await StudentProfile.create({
        user: user._id,
        phone: `+91 98765${String(10000 + idx).slice(-5)}`,
        location: cfg.location,
        bio: `Final-year ${cfg.dept} student passionate about building scalable production systems and solving real-world engineering challenges.`,
        university: 'National Institute of Technology',
        degree: 'B.Tech',
        department: cfg.dept,
        enrollmentNumber: `NIT2022${String(idx + 1).padStart(3, '0')}`,
        graduationYear: cfg.gradYear,
        cgpa: cfg.cgpa,
        education: [
          {
            institution: 'National Institute of Technology',
            degree: 'B.Tech',
            fieldOfStudy: cfg.dept,
            startYear: cfg.gradYear - 4,
            endYear: cfg.gradYear,
            grade: `${cfg.cgpa} CGPA`,
            isCurrent: true
          }
        ],
        skills: cfg.skills.map((name, sIdx) => ({
          name,
          level: sIdx < 2 ? 'Advanced' : 'Intermediate'
        })),
        resume: { ...resumeAsset, uploadedAt: new Date() },
        links: {
          github: `https://github.com/${cfg.name.toLowerCase().replace(/\s+/g, '')}`,
          linkedin: `https://linkedin.com/in/${cfg.name.toLowerCase().replace(/\s+/g, '-')}`,
          portfolio: `https://${cfg.name.toLowerCase().replace(/\s+/g, '')}.dev`
        }
      });

      students.push({ user, profile });
    }

    const internshipSeeds = [
      {
        title: 'Full-Stack MERN Developer Intern',
        companyName: 'CloudScale Technologies',
        category: 'Web & Mobile Development',
        location: 'Bengaluru, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 28000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 4,
        requiredSkills: ['React', 'Node.js', 'MongoDB', 'Express', 'Tailwind CSS'],
        eligibility: { minCgpa: 7.5, eligibleDepartments: ['Computer Science', 'Information Technology'], eligibleGraduationYears: [2026, 2027] },
        deadline: daysFromNow(25),
        startDate: daysFromNow(-65),
        endDate: daysFromNow(-2),
        status: 'Open',
        description:
          'Build responsive SaaS dashboards and RESTful microservices using React, Node.js, Express, and MongoDB. Collaborate with senior engineers on code reviews, automated testing, and CI/CD pipelines.'
      },
      {
        title: 'Machine Learning & AI Research Intern',
        companyName: 'NeuralBridge Labs',
        category: 'Data Science & AI',
        location: 'Hyderabad, India',
        workMode: 'On-site',
        isPaid: true,
        stipend: { amount: 35000, currency: 'INR', period: 'Month' },
        duration: '4 Months',
        durationMonths: 4,
        openings: 2,
        requiredSkills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL', 'Pandas'],
        eligibility: { minCgpa: 8.0, eligibleDepartments: ['Computer Science', 'Information Technology', 'Data Science'] },
        deadline: daysFromNow(20),
        startDate: daysFromNow(30),
        endDate: daysFromNow(150),
        status: 'Open',
        description:
          'Work alongside applied scientists on NLP pipelines, model evaluation benchmarks, and production inference optimization.'
      },
      {
        title: 'Cloud & DevOps Engineering Intern',
        companyName: 'InfraPulse Systems',
        category: 'Cloud & DevOps',
        location: 'Pune, India',
        workMode: 'Remote',
        isPaid: true,
        stipend: { amount: 25000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 3,
        requiredSkills: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Linux'],
        eligibility: { minCgpa: 7.0 },
        deadline: daysFromNow(18),
        startDate: daysFromNow(25),
        endDate: daysFromNow(205),
        status: 'Open',
        description:
          'Automate cloud infrastructure provisioning with Terraform, containerize Node/Python services, and enhance observability dashboards.'
      },
      {
        title: 'Product UI/UX Design Intern',
        companyName: 'PixelCraft Studio',
        category: 'UI/UX Design',
        location: 'Remote',
        workMode: 'Remote',
        isPaid: true,
        stipend: { amount: 18000, currency: 'INR', period: 'Month' },
        duration: '3 Months',
        durationMonths: 3,
        openings: 2,
        requiredSkills: ['Figma', 'UI/UX', 'Prototyping', 'Tailwind CSS'],
        eligibility: { minCgpa: 7.0 },
        deadline: daysFromNow(14),
        startDate: daysFromNow(-100),
        endDate: daysFromNow(-10),
        status: 'Open',
        description:
          'Design user-centered enterprise web flows, interactive prototypes, and accessible component libraries in Figma.'
      },
      {
        title: 'Backend Systems Engineering Intern',
        companyName: 'FinStack Ledger',
        category: 'Software Engineering',
        location: 'Mumbai, India',
        workMode: 'On-site',
        isPaid: true,
        stipend: { amount: 40000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 3,
        requiredSkills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker', 'REST APIs'],
        eligibility: { minCgpa: 8.0 },
        deadline: daysFromNow(30),
        startDate: daysFromNow(40),
        endDate: daysFromNow(220),
        status: 'Open',
        description:
          'Develop high-throughput financial APIs, implement idempotent transaction workflows, and improve query performance.'
      },
      {
        title: 'Cybersecurity Analyst Intern',
        companyName: 'ShieldCore Security',
        category: 'Cybersecurity',
        location: 'Delhi NCR, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 22000, currency: 'INR', period: 'Month' },
        duration: '4 Months',
        durationMonths: 4,
        openings: 2,
        requiredSkills: ['Cybersecurity', 'Linux', 'OWASP', 'Network Security', 'Python'],
        eligibility: { minCgpa: 7.5 },
        deadline: daysFromNow(22),
        startDate: daysFromNow(35),
        endDate: daysFromNow(155),
        status: 'Open',
        description:
          'Conduct web application vulnerability assessments, audit API security postures, and build automated security scanning scripts.'
      },
      {
        title: 'Business Intelligence & Analytics Intern',
        companyName: 'MetricWave Analytics',
        category: 'Business & Analytics',
        location: 'Bengaluru, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 20000, currency: 'INR', period: 'Month' },
        duration: '3 Months',
        durationMonths: 3,
        openings: 3,
        requiredSkills: ['SQL', 'Power BI', 'Python', 'Tableau', 'Statistics'],
        eligibility: { minCgpa: 7.5 },
        deadline: daysFromNow(16),
        startDate: daysFromNow(22),
        endDate: daysFromNow(112),
        status: 'Open',
        description:
          'Build executive KPI dashboards, clean multi-source datasets, and uncover conversion insights for SaaS growth teams.'
      },
      {
        title: 'Embedded IoT Firmware Intern',
        companyName: 'VoltSense Robotics',
        category: 'Embedded & IoT',
        location: 'Mumbai, India',
        workMode: 'On-site',
        isPaid: true,
        stipend: { amount: 24000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 2,
        requiredSkills: ['C++', 'Embedded C', 'IoT', 'MQTT', 'Python'],
        eligibility: { minCgpa: 7.5, eligibleDepartments: ['Electronics & Communication', 'Computer Science'] },
        deadline: daysFromNow(28),
        startDate: daysFromNow(35),
        endDate: daysFromNow(215),
        status: 'Open',
        description:
          'Program microcontroller telemetry nodes, optimize MQTT broker throughput, and test real-time sensor calibration pipelines.'
      },
      {
        title: 'Mobile App Developer Intern (React Native)',
        companyName: 'SwiftCart Commerce',
        category: 'Web & Mobile Development',
        location: 'Pune, India',
        workMode: 'Remote',
        isPaid: true,
        stipend: { amount: 22000, currency: 'INR', period: 'Month' },
        duration: '4 Months',
        durationMonths: 4,
        openings: 3,
        requiredSkills: ['React Native', 'JavaScript', 'REST APIs', 'Firebase'],
        eligibility: { minCgpa: 7.0 },
        deadline: daysFromNow(19),
        startDate: daysFromNow(28),
        endDate: daysFromNow(148),
        status: 'Open',
        description:
          'Build cross-platform mobile features, offline cart sync, and push notification experiences for 500K+ active shoppers.'
      },
      {
        title: 'Associate Product Management Intern',
        companyName: 'LaunchPad SaaS',
        category: 'Product Management',
        location: 'Gurugram, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 25000, currency: 'INR', period: 'Month' },
        duration: '3 Months',
        durationMonths: 3,
        openings: 2,
        requiredSkills: ['Product Strategy', 'SQL', 'Figma', 'Analytics', 'Agile'],
        eligibility: { minCgpa: 7.5 },
        deadline: daysFromNow(21),
        startDate: daysFromNow(30),
        endDate: daysFromNow(120),
        status: 'Open',
        description:
          'Partner with engineering and design leads to write PRDs, prioritize sprint backlogs, and run A/B user experiments.'
      },
      {
        title: 'Frontend React Engineering Intern',
        companyName: 'Veloce Web Labs',
        category: 'Web & Mobile Development',
        location: 'Bengaluru, India',
        workMode: 'Remote',
        isPaid: true,
        stipend: { amount: 26000, currency: 'INR', period: 'Month' },
        duration: '5 Months',
        durationMonths: 5,
        openings: 4,
        requiredSkills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL'],
        eligibility: { minCgpa: 7.5 },
        deadline: daysFromNow(27),
        startDate: daysFromNow(35),
        endDate: daysFromNow(185),
        status: 'Open',
        description:
          'Craft high-performance web interfaces with React, TypeScript, and GraphQL while maintaining strict accessibility standards.'
      },
      {
        title: 'Open Source Software Engineering Intern',
        companyName: 'CivicTech Foundation',
        category: 'Software Engineering',
        location: 'Remote',
        workMode: 'Remote',
        isPaid: false,
        stipend: { amount: 0, currency: 'INR', period: 'Unpaid' },
        duration: '2 Months',
        durationMonths: 2,
        openings: 5,
        requiredSkills: ['Node.js', 'React', 'MongoDB', 'Git'],
        eligibility: { minCgpa: 6.5 },
        deadline: daysFromNow(35),
        startDate: daysFromNow(40),
        endDate: daysFromNow(100),
        status: 'Open',
        description:
          'Contribute to public-good digital infrastructure tools with mentorship from senior open-source maintainers.'
      },
      {
        title: 'Platform Reliability Engineering Intern',
        companyName: 'GridScale Cloud',
        category: 'Cloud & DevOps',
        location: 'Hyderabad, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 30000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 2,
        requiredSkills: ['AWS', 'Terraform', 'Kubernetes', 'Python', 'Linux'],
        eligibility: { minCgpa: 8.0 },
        deadline: daysFromNow(24),
        startDate: daysFromNow(32),
        endDate: daysFromNow(212),
        status: 'Open',
        description:
          'Improve service SLAs, automate chaos testing scenarios, and build deployment verification tooling.'
      },
      {
        title: 'Campus Innovation Lab Intern',
        companyName: 'EduSpark Ventures',
        category: 'Other',
        location: 'Chennai, India',
        workMode: 'On-site',
        isPaid: false,
        stipend: { amount: 0, currency: 'INR', period: 'Unpaid' },
        duration: '3 Months',
        durationMonths: 3,
        openings: 4,
        requiredSkills: ['JavaScript', 'Git', 'REST APIs'],
        eligibility: { minCgpa: 6.0 },
        deadline: daysFromNow(15),
        startDate: daysFromNow(25),
        endDate: daysFromNow(115),
        status: 'Open',
        description:
          'Prototype educational web utilities and student productivity tools in a collaborative campus incubator.'
      },
      {
        title: 'Junior QA & Automation Intern',
        companyName: 'VerifyFlow Software',
        category: 'Software Engineering',
        location: 'Pune, India',
        workMode: 'Hybrid',
        isPaid: true,
        stipend: { amount: 16000, currency: 'INR', period: 'Month' },
        duration: '4 Months',
        durationMonths: 4,
        openings: 2,
        requiredSkills: ['JavaScript', 'Python', 'REST APIs', 'Git'],
        eligibility: { minCgpa: 7.0 },
        deadline: daysFromNow(-5), // Expired -> will auto-close
        startDate: daysFromNow(10),
        endDate: daysFromNow(130),
        status: 'Closed',
        description:
          'Write end-to-end Playwright and API regression test suites integrated into GitHub Actions.'
      },
      {
        title: 'Data Engineering & ETL Intern',
        companyName: 'StreamLake Data',
        category: 'Data Science & AI',
        location: 'Bengaluru, India',
        workMode: 'On-site',
        isPaid: true,
        stipend: { amount: 32000, currency: 'INR', period: 'Month' },
        duration: '6 Months',
        durationMonths: 6,
        openings: 2,
        requiredSkills: ['Python', 'SQL', 'AWS', 'Docker'],
        eligibility: { minCgpa: 8.0 },
        deadline: daysFromNow(29),
        startDate: daysFromNow(40),
        endDate: daysFromNow(220),
        status: 'Open',
        description:
          'Design resilient data ingestion pipelines, optimize warehouse schemas, and monitor batch job quality.'
      }
    ];

    const internships = [];
    for (const item of internshipSeeds) {
      const created = await Internship.create({
        ...item,
        contactInfo: {
          name: `${item.companyName} University Recruiting`,
          email: `careers@${item.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
          phone: '+91 80 4000 1200'
        },
        createdBy: admin._id
      });
      internships.push(created);
    }

    // Create sample applications covering the full lifecycle
    const makeApp = async (studentIdx, internshipIdx, status, historyStatuses, daysAgo = 10) => {
      const st = students[studentIdx];
      const intern = internships[internshipIdx];
      const submittedAt = daysFromNow(-daysAgo);
      const history = historyStatuses.map((hStatus, i) => ({
        status: hStatus,
        changedBy: i === 0 ? st.user._id : admin._id,
        note: `Transitioned to ${hStatus}`,
        changedAt: daysFromNow(-daysAgo + i)
      }));

      return Application.create({
        student: st.user._id,
        internship: intern._id,
        resumeSnapshot: st.profile.resume,
        coverLetter: `I am excited to apply for the ${intern.title} role at ${intern.companyName}. My academic projects and skills align strongly with your team's goals.`,
        status,
        statusHistory: history,
        submittedAt
      });
    };

    // 0: Aarav -> CloudScale MERN -> Offer Accepted + Ongoing/Completed -> Completion Pending Verification
    const app0 = await makeApp(
      0,
      0,
      'Offer Accepted',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interview Completed', 'Selected', 'Offer Released', 'Offer Accepted'],
      70
    );
    // 1: Aarav -> Frontend React -> Interview Scheduled (upcoming)
    const app1 = await makeApp(
      0,
      10,
      'Interview Scheduled',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'],
      12
    );
    // 2: Aarav -> Backend Systems -> Under Review
    const app2 = await makeApp(0, 4, 'Under Review', ['Applied', 'Under Review'], 5);

    // 3: Priya -> ML Research -> Offer Released (pending response)
    const app3 = await makeApp(
      1,
      1,
      'Offer Released',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interview Completed', 'Selected', 'Offer Released'],
      25
    );
    // 4: Priya -> Data Engineering -> Shortlisted
    const app4 = await makeApp(1, 15, 'Shortlisted', ['Applied', 'Under Review', 'Shortlisted'], 9);

    // 5: Ananya -> Product UI/UX -> Offer Accepted + Verified Completion!
    const app5 = await makeApp(
      3,
      3,
      'Offer Accepted',
      ['Applied', 'Shortlisted', 'Interview Scheduled', 'Interview Completed', 'Selected', 'Offer Released', 'Offer Accepted'],
      110
    );

    // 6: Sneha -> Frontend React -> Selected
    const app6 = await makeApp(
      5,
      10,
      'Selected',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interview Completed', 'Selected'],
      18
    );

    // 7: Rohan -> Cloud & DevOps -> Interview Scheduled
    const app7 = await makeApp(
      2,
      2,
      'Interview Scheduled',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'],
      8
    );

    // 8: Kabir -> Embedded IoT -> Applied
    const app8 = await makeApp(4, 7, 'Applied', ['Applied'], 3);

    // 9: Vikram -> Cybersecurity -> Interview Completed
    const app9 = await makeApp(
      6,
      5,
      'Interview Completed',
      ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Interview Completed'],
      14
    );

    // 10: Divya -> BI & Analytics -> Offer Rejected
    const app10 = await makeApp(
      7,
      6,
      'Offer Rejected',
      ['Applied', 'Shortlisted', 'Selected', 'Offer Released', 'Offer Rejected'],
      28
    );

    // 11: Siddharth -> Open Source -> Rejected
    const app11 = await makeApp(10, 11, 'Rejected', ['Applied', 'Under Review', 'Rejected'], 16);

    // 12: Megha -> Mobile App -> Withdrawn
    const app12 = await makeApp(9, 8, 'Withdrawn', ['Applied', 'Under Review', 'Withdrawn'], 11);

    // 13: Arjun -> Platform Reliability -> Applied
    const app13 = await makeApp(8, 12, 'Applied', ['Applied'], 2);

    // 14: Neha -> Associate PM -> Shortlisted
    const app14 = await makeApp(11, 9, 'Shortlisted', ['Applied', 'Under Review', 'Shortlisted'], 6);

    // Interviews
    const makeDateWindow = (daysOffset, timeStr, duration = 45) => {
      const dateStr = dateStrFromNow(daysOffset);
      const start = new Date(`${dateStr}T${timeStr}:00`);
      const end = new Date(start.getTime() + duration * 60 * 1000);
      return {
        scheduledDate: new Date(`${dateStr}T00:00:00.000Z`),
        scheduledTime: timeStr,
        durationMinutes: duration,
        startDateTime: start,
        endDateTime: end
      };
    };

    const iv1 = await Interview.create({
      application: app1._id,
      student: students[0].user._id,
      internship: internships[10]._id,
      round: 'Technical Round 1 — React & System Design',
      ...makeDateWindow(4, '11:00', 60),
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/velo-react-round1',
      interviewerName: 'Karthik Subramanian',
      interviewerEmail: 'karthik@veloceweb.com',
      status: 'Scheduled',
      studentNotes: 'Review React Fiber reconciliation, hooks patterns, and GraphQL caching.',
      result: 'Pending',
      createdBy: admin._id
    });

    await Interview.create({
      application: app7._id,
      student: students[2].user._id,
      internship: internships[2]._id,
      round: 'Cloud Architecture & Kubernetes Assessment',
      ...makeDateWindow(5, '15:00', 45),
      mode: 'Online',
      meetingLinkOrLocation: 'https://zoom.us/j/9948271625',
      interviewerName: 'Nandini Gupta',
      interviewerEmail: 'nandini@infrapulse.io',
      status: 'Scheduled',
      result: 'Pending',
      createdBy: admin._id
    });

    await Interview.create({
      application: app9._id,
      student: students[6].user._id,
      internship: internships[5]._id,
      round: 'Security Practical & OWASP Top 10',
      ...makeDateWindow(-3, '10:30', 60),
      mode: 'In-Person',
      meetingLinkOrLocation: 'Placement Cell Room 204, Tech Block',
      interviewerName: 'Rajeshwari Menon',
      interviewerEmail: 'rajeshwari@shieldcore.sec',
      status: 'Completed',
      adminFeedback: 'Strong understanding of XSS, CSRF, and Linux hardening.',
      result: 'Passed',
      createdBy: admin._id
    });

    await Interview.create({
      application: app6._id,
      student: students[5].user._id,
      internship: internships[10]._id,
      round: 'Final Engineering Panel',
      ...makeDateWindow(-6, '14:00', 45),
      mode: 'Online',
      meetingLinkOrLocation: 'https://meet.google.com/velo-panel-final',
      interviewerName: 'Karthik Subramanian',
      status: 'Completed',
      adminFeedback: 'Excellent TypeScript coding speed and architecture clarity.',
      result: 'Passed',
      createdBy: admin._id
    });

    // Offers
    const offerPdf0 = await createSamplePdfFile('offers', 'offer-aarav-cloudscale.pdf', [
      'INTERNSHIP OFFER LETTER - CloudScale Technologies',
      `Candidate: ${students[0].user.name}`,
      'Role: Full-Stack MERN Developer Intern',
      'Stipend: INR 28,000 / Month | Duration: 6 Months',
      'Status: Accepted Offer'
    ]);

    const offer0 = await Offer.create({
      application: app0._id,
      student: students[0].user._id,
      internship: internships[0]._id,
      offeredStipend: { amount: 28000, currency: 'INR', period: 'Month' },
      duration: '6 Months',
      joiningDate: daysFromNow(-65),
      expirationDate: daysFromNow(-55),
      offerLetter: offerPdf0,
      terms: 'Full-time hybrid internship with mentorship and PPO evaluation.',
      status: 'Accepted',
      respondedAt: daysFromNow(-67),
      createdBy: admin._id
    });

    const offerPdf3 = await createSamplePdfFile('offers', 'offer-priya-neuralbridge.pdf', [
      'INTERNSHIP OFFER LETTER - NeuralBridge Labs',
      `Candidate: ${students[1].user.name}`,
      'Role: Machine Learning & AI Research Intern',
      'Stipend: INR 35,000 / Month | Duration: 4 Months',
      'Please respond before the offer expiration deadline.'
    ]);

    await Offer.create({
      application: app3._id,
      student: students[1].user._id,
      internship: internships[1]._id,
      offeredStipend: { amount: 35000, currency: 'INR', period: 'Month' },
      duration: '4 Months',
      joiningDate: daysFromNow(30),
      expirationDate: daysFromNow(10),
      offerLetter: offerPdf3,
      terms: 'On-site research internship in Hyderabad.',
      status: 'Released',
      createdBy: admin._id
    });

    const offerPdf5 = await createSamplePdfFile('offers', 'offer-ananya-pixelcraft.pdf', [
      'INTERNSHIP OFFER LETTER - PixelCraft Studio',
      `Candidate: ${students[3].user.name}`,
      'Role: Product UI/UX Design Intern',
      'Stipend: INR 18,000 / Month | Duration: 3 Months',
      'Status: Accepted Offer'
    ]);

    const offer5 = await Offer.create({
      application: app5._id,
      student: students[3].user._id,
      internship: internships[3]._id,
      offeredStipend: { amount: 18000, currency: 'INR', period: 'Month' },
      duration: '3 Months',
      joiningDate: daysFromNow(-100),
      expirationDate: daysFromNow(-90),
      offerLetter: offerPdf5,
      terms: 'Remote design internship.',
      status: 'Accepted',
      respondedAt: daysFromNow(-102),
      createdBy: admin._id
    });

    const offerPdf10 = await createSamplePdfFile('offers', 'offer-divya-metricwave.pdf', [
      'INTERNSHIP OFFER LETTER - MetricWave Analytics',
      `Candidate: ${students[7].user.name}`,
      'Role: Business Intelligence & Analytics Intern',
      'Stipend: INR 20,000 / Month | Duration: 3 Months'
    ]);

    await Offer.create({
      application: app10._id,
      student: students[7].user._id,
      internship: internships[6]._id,
      offeredStipend: { amount: 20000, currency: 'INR', period: 'Month' },
      duration: '3 Months',
      joiningDate: daysFromNow(22),
      expirationDate: daysFromNow(5),
      offerLetter: offerPdf10,
      status: 'Rejected',
      respondedAt: daysFromNow(-3),
      responseNote: 'Pursuing another specialization opportunity.',
      createdBy: admin._id
    });

    // Progress & Completion Records
    const progress0 = await InternshipProgress.create({
      application: app0._id,
      offer: offer0._id,
      student: students[0].user._id,
      internship: internships[0]._id,
      lifecycleStatus: 'Completion Pending Verification',
      joiningDate: daysFromNow(-65),
      expectedEndDate: daysFromNow(-2),
      actualEndDate: daysFromNow(-2),
      supervisorName: 'Vikramaditya Sen',
      supervisorEmail: 'v.sen@cloudscale.tech',
      milestones: [
        { title: 'Onboarding & Environment Setup', completed: true, completedAt: daysFromNow(-60) },
        { title: 'API Gateway & Auth Module', completed: true, completedAt: daysFromNow(-35) },
        { title: 'Final Production Release & Demo', completed: true, completedAt: daysFromNow(-3) }
      ],
      progressLogs: [
        { date: daysFromNow(-45), summary: 'Built JWT RBAC middleware and Mongoose schemas.', hoursLogged: 40 },
        { date: daysFromNow(-10), summary: 'Completed analytics dashboard and load testing.', hoursLogged: 38 }
      ]
    });

    const cert0 = await createSamplePdfFile('certificates', 'cert-aarav-cloudscale.pdf', [
      'CERTIFICATE OF INTERNSHIP COMPLETION',
      `This certifies that ${students[0].user.name} successfully completed`,
      'the Full-Stack MERN Developer Internship at CloudScale Technologies.',
      `Supervisor: Vikramaditya Sen | Period: ${dateStrFromNow(-65)} to ${dateStrFromNow(-2)}`
    ]);

    await CompletionRecord.create({
      progress: progress0._id,
      application: app0._id,
      student: students[0].user._id,
      internship: internships[0]._id,
      startDate: daysFromNow(-65),
      endDate: daysFromNow(-2),
      companySupervisor: 'Vikramaditya Sen',
      supervisorEmail: 'v.sen@cloudscale.tech',
      completionDescription:
        'Designed and delivered customer-facing analytics widgets, optimized MongoDB aggregation pipelines, and wrote automated REST API integration tests.',
      skillsLearned: ['React', 'Node.js', 'MongoDB Aggregation', 'Docker'],
      certificate: cert0,
      studentFeedback: 'Great mentorship and real production ownership.',
      verificationStatus: 'Pending'
    });

    const progress5 = await InternshipProgress.create({
      application: app5._id,
      offer: offer5._id,
      student: students[3].user._id,
      internship: internships[3]._id,
      lifecycleStatus: 'Verified',
      joiningDate: daysFromNow(-100),
      expectedEndDate: daysFromNow(-10),
      actualEndDate: daysFromNow(-10),
      supervisorName: 'Meera Kapoor',
      supervisorEmail: 'meera@pixelcraft.design',
      milestones: [
        { title: 'Design System Audit', completed: true, completedAt: daysFromNow(-85) },
        { title: 'Interactive Checkout Prototype', completed: true, completedAt: daysFromNow(-45) },
        { title: 'Accessibility Handoff', completed: true, completedAt: daysFromNow(-12) }
      ]
    });

    const cert5 = await createSamplePdfFile('certificates', 'cert-ananya-pixelcraft.pdf', [
      'CERTIFICATE OF INTERNSHIP COMPLETION - VERIFIED',
      `Awarded to ${students[3].user.name} for Product UI/UX Design Internship`,
      'Company: PixelCraft Studio | Supervisor: Meera Kapoor',
      `Duration: ${dateStrFromNow(-100)} to ${dateStrFromNow(-10)}`
    ]);

    await CompletionRecord.create({
      progress: progress5._id,
      application: app5._id,
      student: students[3].user._id,
      internship: internships[3]._id,
      startDate: daysFromNow(-100),
      endDate: daysFromNow(-10),
      companySupervisor: 'Meera Kapoor',
      supervisorEmail: 'meera@pixelcraft.design',
      completionDescription:
        'Created the v2 Figma design token library and led usability testing across 18 customer interviews.',
      skillsLearned: ['Design Systems', 'Figma Variables', 'User Research'],
      certificate: cert5,
      studentFeedback: 'Loved collaborating directly with product managers and engineers.',
      verificationStatus: 'Approved',
      adminRemarks: 'Verified with PixelCraft HR confirmation.',
      verifiedBy: admin._id,
      verifiedAt: daysFromNow(-4)
    });

    // Notifications & Activity Logs
    await Notification.insertMany([
      {
        recipient: students[0].user._id,
        title: 'Upcoming Technical Interview',
        message: `Your Technical Round 1 with Veloce Web Labs is scheduled for ${dateStrFromNow(4)} at 11:00.`,
        type: 'interview',
        relatedEntity: { model: 'Interview', id: iv1._id },
        sentBy: admin._id
      },
      {
        recipient: students[0].user._id,
        title: 'Completion Record Pending Verification',
        message: 'Your completion certificate for CloudScale Technologies has been submitted and is awaiting admin review.',
        type: 'completion',
        sentBy: admin._id
      },
      {
        recipient: students[1].user._id,
        title: 'New Internship Offer Released!',
        message: 'NeuralBridge Labs has released an offer for Machine Learning & AI Research Intern. Respond before expiry.',
        type: 'offer',
        sentBy: admin._id
      },
      {
        recipient: students[3].user._id,
        title: 'Completion Certificate Approved',
        message: 'Your completion certificate for PixelCraft Studio has been verified by the Placement Cell.',
        type: 'completion',
        isRead: true,
        readAt: daysFromNow(-3),
        sentBy: admin._id
      }
    ]);

    await ActivityLog.insertMany([
      {
        actor: admin._id,
        action: 'SEED_DATABASE',
        entityType: 'System',
        summary: 'Initialized lab exhibition dataset (1 admin, 12 students, 16 internships)'
      },
      {
        actor: students[0].user._id,
        action: 'COMPLETION_SUBMITTED',
        entityType: 'CompletionRecord',
        summary: 'Aarav Sharma submitted completion certificate for CloudScale Technologies'
      },
      {
        actor: admin._id,
        action: 'COMPLETION_APPROVED',
        entityType: 'CompletionRecord',
        summary: 'Verified completion record for Ananya Iyer at PixelCraft Studio'
      },
      {
        actor: admin._id,
        action: 'OFFER_RELEASED',
        entityType: 'Offer',
        summary: 'Released offer to Priya Nair for NeuralBridge Labs'
      }
    ]);

    console.log('Seed completed successfully!');
    console.log(`- Admin account: ${adminEmail}`);
    console.log(`- Students seeded: ${students.length} (e.g., aarav.sharma@student.edu, priya.nair@student.edu)`);
    console.log(`- Internships seeded: ${internships.length}`);
    console.log('- Applications, Interviews, Offers, Progress & Completion Records seeded.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seed();
