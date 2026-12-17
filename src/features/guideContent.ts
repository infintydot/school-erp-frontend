const signIn = [
  'How do I sign in?',
  'Open your school’s link. If your school gave you a school code, enter it under School code.',
  'Enter the email address and password your school registered for you. Select Sign in.',
  'If you cannot sign in, ask the school office to check your email address and account type. Keep your password private.',
];

const overview = [
  'Where can I find my child’s marks?',
  'Open Student Overview. If you have more than one child, select the child’s name first.',
  'Look under Recent Test Marks for individual results. Recent Exam Average shows the overall score for recent exams.',
  'If a child is missing, ask the school office to link your parent account to the student’s record.',
];

const attendance = [
  'Was my child in class today?',
  'Open Attendance & Conduct (Activity on mobile). Check Today’s Attendance Status for the selected child.',
  'Scroll down for teacher ratings on behaviour, sports and other activities.',
  'If you received an absence alert by mistake, contact the class teacher with your child’s name and the date.',
];

const payment = [
  'How do I pay fees or get a receipt?',
  'Open Fees & Receipts. Check the child’s name, fee title, due date and amount under Fee Ledgers & Digital Receipts.',
  'For an unpaid fee, select Pay Now (UPI/Card). Choose a payment method and follow the prompts.',
  'For a paid fee, select Receipt beside the payment. If money was deducted but the fee still shows as unpaid, share the payment reference with the school office before trying again.',
];

const meeting = [
  'How do I read notices or request a teacher meeting?',
  'Open Notes & PTA. Read Direct Class Teacher Notes for class messages and School Announcements for school notices.',
  'To meet the teacher, choose a preferred date and time. Under Discussion Agenda, write what you want to talk about.',
  'Select Request PTA Appointment. Wait for the school to confirm the time.',
];

const bus = [
  'Where is the school bus?',
  'Choose your child in Student Overview, then open Live Bus Tracking (Bus GPS on mobile).',
  'Check the bus location. If the map is unavailable, ask the transport office to check the route assigned to your child and whether tracking is active.',
];

const register = [
  'How do I mark daily attendance?',
  'As a class teacher, open Daily Attendance and check the class and date.',
  'Mark each student Present, Absent or Late. If you use All Present, update anyone who is absent or late.',
  'Check the totals before selecting Submit & Sync Attendance. Parents of absent students receive an alert.',
];

const broadcast = [
  'How do I send a reminder to one class?',
  'Open Parent Broadcasts and find New Class Broadcast. Choose the class and alert category.',
  'Enter a short title and a message with the action and date. For example, “Please bring your science notebook on Monday.”',
  'Check the class again and select Send Broadcast Alert. Leave out private details about individual students.',
];

const circular = [
  'How do I publish a school notice?',
  'Open Announcements and find Publish Circular. Enter a title and choose a category.',
  'Choose the Target Audience. For a notice meant for one class, set Target Class too.',
  'Write the notice in Circular Body. Add an expiry date if needed, publish it and check Published Circulars.',
];

const reminders = [
  'How do I follow up on unpaid fees?',
  'Open Fees & Reminders with an account that has access to fees.',
  'Find the student and check the outstanding fee against recent payments. Resolve any reported payment issue before sending a reminder.',
  'Choose a reminder channel for that student. Check the recipient and amount before sending.',
];

const staffFiles = [
  'Upload and verify staff documents',
  'Find the employee in the staff list and check the employee code. Open Docs beside their name.',
  'Select Aadhaar, PAN, a certificate or another document type. Keep identity numbers out of titles and remarks.',
  'Select Choose & Upload File. Use a PDF, JPG, PNG or WebP file up to 10 MB. Check that it appears under the correct employee.',
  'Open the uploaded file to check it before marking it verified or rejected. If an upload fails after creating a staff account, retry from Docs on the existing account.',
];

export const topics: Record<string, string[][]> = {
  '/login': [signIn, ['How do I change roles?', 'If you have multiple roles, open Settings and use Role Workspace Switcher to change your menu.']],
  '/join': [['Register with an invitation', 'Open the link your school sent you. If entering a code manually, use the school workspace slug (the short school name in the link) and Invite Code supplied by the school.', 'Check the school name and whether the form is for a student or employee. Fill in the requested details and submit once.', 'Registration Submitted means the school received your request. Wait for approval and sign-in instructions. Ask the school for a new link if yours has expired.']],
  '/profile': [['Check your identity and permissions', 'Open Profile and confirm the email address and school shown under Identity & Active Role.', 'Check the active role before reporting a missing menu. If a role is missing, contact your school administrator with the name of the role you need.']],
  '/settings': [['Switch roles and adjust preferences', 'Check Account Profile. If Role Workspace Switcher appears, select the role you need for your next task.', 'Under Preferences & Guide, review the available display options or open this guide.'], ['Check access to a feature', 'Review Security & Access and any assigned departments. Sub-admins see only the departments assigned to them.', 'School administrators can check Enabled School Modules and review staff roles. If a module is unavailable across the school, ask the platform administrator to check the school plan.']],
  '/staff/leaves': [['Apply for time off', 'Check your remaining casual, sick or earned leave. If Staff Profile Not Linked appears, ask HR to link your account.', 'Choose the leave type, enter the dates and give a reason. Check the dates before submitting.', 'Look in your applications for the decision from HR or the school administrator.']],
  '/parent': [overview],
  '/parent/fees': [payment],
  '/parent/activity': [attendance],
  '/parent/pta': [meeting],
  '/parent/bus': [bus],
  '/school-admin': [['Review the school day', 'Check whether you are in School Overview or Department Workspace. The latter shows only your assigned areas.', 'Review the available totals and open the matching menu, such as Fees & Reminders, to check individual records.']],
  '/school-admin/directory': [staffFiles, ['Admit a student', 'In Student Directory, select Admit New Student. Enter the admission number, roll number, class and guardian details.', 'Save and find the student in the correct section. Check the guardian contact before sending notices.'], ['Manage staff and roles', 'Find the employee in Staff Directory. Check identity details and the assigned role before making changes.', 'For a sub-admin, choose the departments they manage. Review the saved assignments with the employee.'], ['Assign teachers', 'Open Class & Subject Teacher Mapping. Choose the class and section, then select the class teacher.', 'Match each subject to its teacher. Check the assignments if a teacher cannot see their class.']],
  '/invites': [['Create a self-join link', 'In Shareable Self-Join Links, choose who the invitation is for. Set the intended role or class, expiry and usage limit.', 'Create the link and share it only with the intended applicants.'], ['Approve registrations', 'Open Self-Registration Approval Queue and review pending requests. Compare the applicant’s details with school records.', 'Confirm the class or staff role before approving. Check the updated status before telling the applicant to sign in.'], ['Import a CSV file', 'Use the school import template and keep its column names. Add one record per row and save as CSV.', 'Review the preview and correct any flagged rows before importing. Check the directory for the new entries before uploading again.']],
  '/school-admin/academics': [['Set up classes and subjects', 'Choose the academic year. Under Create Class & Section, enter the grade and section, for example Grade 6, Section B.', 'Add the subjects for the class and check teacher assignments in the directory.'], ['Build a weekly timetable', 'Select a class and day. Set the period time, subject and teacher.', 'Save the period and check the weekly view for overlapping lessons.']],
  '/school-admin/exams': [['Schedule a school exam', 'Choose the academic year, class, section and subject. Give the exam a clear title.', 'Enter the exam date and times. Check hall and invigilator availability before assigning them.', 'Save and review the timetable for clashes with other classes.']],
  '/school-admin/hr': [staffFiles, ['Record staff attendance', 'Under Record Staff In & Out, choose the date, staff member and attendance status.', 'Enter the applicable check-in and check-out times. Save and check the daily count.'], ['Review leave and holidays', 'Open pending leave requests. Check the dates against the holiday calendar and available balance.', 'Record the decision and check the updated request status.'], ['Prepare monthly payroll', 'Review staff salary profiles and attendance, including unpaid leave. Choose the payroll month.', 'Check existing payroll runs before starting another. Review the resulting payslips for that month.']],
  '/school-admin/fees': [['Set fees and record a payment', 'Check the fee structure, class, amount and due date before assigning fees.', 'For an offline payment, locate the student under Student Fee Dues & Parent Follow-Up. Match the fee and enter the amount received.', 'Save once. Verify the receipt and remaining balance before giving the receipt to the family.'], reminders],
  '/school-admin/expenses': [['Log and review expenses', 'Under Add New Expense, enter a description, category, date and amount from the bill.', 'Save, then filter by month and category. Check that the expense appears once in the totals.']],
  '/school-admin/inventory': [['Add stock and monitor supplies', 'In Add Inventory Item, enter a unique SKU / Code, item name, category and purchase date.', 'Enter quantity and unit cost. Set Reorder At to the minimum quantity you want to keep.', 'Adjust the quantity when goods are received or issued. Compare the ledger with a physical count.']],
  '/school-admin/transport': [['Create a route and assign a driver', 'Enter the route code, name and vehicle number. Link the correct van driver account.', 'Assign student pickup and drop stops. Check the route list with the driver before the first trip.', 'Use the latest GPS update to check progress. An old update may no longer show the vehicle’s current position.']],
  '/school-admin/announcements': [circular],
  '/school-admin/ai-usage': [['Check the yearly AI limit', 'The card at the top shows the credits used and left for the whole school, and whether they will last until the contract ends.', 'To add credits, renew the plan or turn AI off, contact your platform provider.'], ['Compare classes', 'Choose a period. The Classes table lists the highest use first, with each class’s part of the yearly limit.', 'Choose a class name to see its use over time, by subject and by topic.']],
  '/class-teacher': [['Review your class roster', 'Confirm your assigned class. Find a student by name and verify the guardian contact before contacting a family.', 'Review pending registrations for your class. If no class is assigned, ask the school administrator to check teacher mapping.']],
  '/class-teacher/my-class': [['Open a student profile', 'Choose a student from My Class. Confirm the name and section.', 'Compare attendance, recent subject marks and conduct history. Review previous PTA appointments before a parent meeting.']],
  '/class-teacher/timetable': [['Update a class period', 'Choose the weekday and period in your assigned class. Enter or update the subject, teacher and times.', 'Save and check the weekly timetable for gaps or overlaps.']],
  '/class-teacher/attendance': [register],
  '/class-teacher/broadcasts': [broadcast],
  '/class-teacher/behavior': [['Rate an activity', 'Select the student and category, such as sports or discipline. Choose a star rating.', 'Write a specific observation about what happened. Review the name and comment before publishing to the parent portal.']],
  '/class-teacher/pta': [['Respond to a meeting request', 'Open Parent Appointment Queue and check the student, agenda and requested time.', 'Choose a decision. If rescheduling, enter the new date and time before saving.', 'After the meeting, record agreed actions under Meeting Notes & Follow-Up Log.']],
  '/subject-teacher': [['Create an assessment', 'In Create Subject Exam, choose the academic year, class, section and subject.', 'Enter the exam title, date and marks. To see where students lose marks, select Add sections and enter the question types. Save before entering scores.']],
  '/subject-teacher/homework': [['Give homework', 'Select Give Homework. Choose one of your classes and subjects, describe the task and set a due date.', 'Enter maximum marks if you want to grade it. Leave it empty to give written feedback only.'], ['Review submitted work', 'Open the homework to see who has submitted, who was late and who has not submitted.', 'Select Review beside a student. Read the answer and open the attached files.', 'Enter marks or feedback and save. To ask for a correction, explain what to fix and choose Return for correction.']],
  '/subject-teacher/marks': [['Enter marks', 'Select the exam. Type the marks in each box, or paste them from Excel. Press Enter to move to the next student. The total is added up for you.', 'Tick Absent for a student who missed the exam. Absent students are left out of the averages.', 'Select Save draft. Only staff can see the marks at this stage.'], ['Publish marks', 'Check the totals and results, then select Publish marks. Students and parents see them straight away.', 'To fix a mistake, change the marks and select Save corrections, or select Unpublish to hide them all.']],
  '/subject-teacher/ai-paper': [['Generate a question paper', 'In Paper Blueprint, select the subject and grade. List the chapters or topics and choose the difficulty.', 'Generate the paper. Review every question for accuracy, coverage and marks before using it with students.']],
  '/subject-teacher/doubts': [['Answer a student question', 'Open a pending item in Doubt Queue. Check the topic and read the whole question.', 'Explain the next step with an example. Submit the answer and check the resolved list.']],
  '/subject-teacher/syllabus': [['Track lesson progress', 'Select the academic year, class and subject. Add the chapter number and topic under Add Syllabus Chapter.', 'Update the chapter status as lessons finish. Review pending chapters when planning the next week.']],
  '/subject-teacher/ai-usage': [['See what students ask about', 'Choose a subject, a class and a period. Most asked topics shows what to go over again in class.', 'Choose a student’s name to see their own topics and how often they ask.'], ['Turn AI help off for a student', 'Use the switch in the student’s row. It applies to your subject only. Turn it on again at any time.']],
  '/student': [['Plan your day', 'Check Daily Class Timetable for your lessons in order.', 'Use My Teachers Directory to find the teacher for a subject. Open Homework Feed to check what is due.']],
  '/student/homework': [['Submit your homework', 'Find the task in Homework Feed and read the instructions and due date. Select Submit homework.', 'Type your answer or add up to 5 photos or PDF files, 10 MB each. Check them and submit.', 'You can change your work until your teacher reviews it. Work sent after the due date is marked Late.'], ['Correct returned work', 'If a task says Returned, read your teacher’s note and select Correct and resubmit.', 'After it is reviewed, your marks and feedback appear on the same task.']],
  '/student/progress': [['Read your marks', 'Find a subject under Subject-Wise Exam Performance. Check the test name and maximum marks.', 'Compare recent results for that subject. If a test is missing, ask your teacher whether scores have been published.']],
  '/student/ai-notes': [['Revise with smart notes', 'Open an available revision guide based on your recent assessments. Read the explanation and try the practice problems.', 'Check uncertain answers with your teacher. If there are no notes yet, check again after marks are available.']],
  '/student/doubts': [['Ask your subject teacher', 'Under Post New Doubt, choose the subject and chapter. Write the question and explain where you got stuck.', 'Submit once. Return to My Doubt History to read the reply.']],
  '/student/library': [['Find and return books', 'Look for a title in School Library Catalog. Ask the librarian about borrowing an available copy.', 'Check My Borrowed Books for your loans and return dates.'], ['View achievements', 'Open Earned Gamification Badges to see awards for activities such as punctuality and homework.']],
  '/van-driver': [['Check your passenger list', 'While parked, check the route code, vehicle and student pickup or drop list. Report missing assignments to the transport office.'], ['Update a trip', 'Choose Start Morning Pickup or Start Afternoon Drop for the assigned route.', 'While parked, allow location access and select Send Live GPS Ping. Check Last GPS. If the update is wrong, contact the transport office.', 'Update the trip status when the route is complete.']],
};
