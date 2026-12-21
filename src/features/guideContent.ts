/** For each page: one or more tasks, each a heading followed by its steps. */

const staffFiles = [
  'Save and check staff documents',
  'Open Students & staff, then Staff, and select the person. Their documents are on the right.',
  'Choose the kind of document, such as Aadhaar, PAN or a certificate, and upload a PDF or photo up to 10 MB.',
  'Open the file to check it, then mark it as verified or rejected.',
];

export const topics: Record<string, string[][]> = {
  '/login': [
    [
      'Sign in',
      'Open your school’s link. If it asks for a school code, type the one your school gave you.',
      'Type your email address and password, then select Sign in.',
      'If it does not work, ask the school office to check your email address. Never share your password.',
    ],
    ['Switch between two roles', 'If you have more than one role, choose it at the top of the page, or under Settings, Switch role.'],
  ],
  '/join': [
    [
      'Join with a link from your school',
      'Open the link. To type the codes yourself, go to the sign-in page and choose to join, then type the school code and invite code.',
      'Check that the name of the school is right, then fill in your details.',
      'Choose a password of at least 8 characters and select Send to the school.',
      'Wait until the school approves it. Then sign in with your email and that password.',
    ],
    ['If the link does not work', 'Links stop working after some days. Ask the school for a new one.'],
  ],
  '/settings': [
    ['Change your name or password', 'Open Settings, then Your account.', 'To change your password, type the old one once and the new one twice.'],
    ['Sign out a phone you lost', 'Open Settings, then Your account. Find Where you are signed in.', 'Select Sign out beside the phone, or Sign out the others.'],
    ['Make tables fit more on the screen', 'Open Settings, then Display & help, and choose compact tables.'],
  ],
  '/staff/leaves': [
    [
      'Ask for leave',
      'The top of the page shows the days you have left this year.',
      'Choose the type and the dates, write a short reason and select Send request.',
      'The answer shows beside your request. You can take back a request while it is waiting.',
    ],
  ],

  '/parent': [['See how your child is doing', 'If you have more than one child, select their name at the top.', 'You see if they are at school today, their latest marks, the next fee and the bus.']],
  '/parent/fees': [
    ['Pay a fee', 'The fee to pay next is at the top. Choose how to pay and select Pay.', 'If your school has not set up online payment, the page says so. No money is taken. Pay at the school office.'],
    ['Get a receipt', 'Under Paid, select Receipt beside the fee. You can print it or save it as a PDF.'],
  ],
  '/parent/activity': [
    ['See attendance for a month', 'Blue days are at school, red days are absent and amber days are late.', 'Use the arrows to see another month. White days have no register.'],
    ['Follow marks and conduct', 'Choose a subject to see every exam and the kinds of question that need practice.', 'Ratings from teachers are under What teachers say.'],
  ],
  '/parent/pta': [
    ['Read notes', 'Notes from the class teacher are at the top. School announcements are below.'],
    ['Meet the class teacher', 'Choose a day and time, and write what you would like to talk about.', 'Select Ask for this meeting. The teacher confirms it or suggests another time.'],
  ],
  '/parent/ai-helper': [
    ['Allow or stop the AI helper', 'Read what it does, tick the box and select Allow. Your child can use it after they read a short notice.', 'To stop it, select Stop using it. The saved AI chats are deleted.'],
  ],
  '/parent/bus': [
    ['Follow the bus', 'The page shows whether the bus is running and when it was last seen.', 'Select See the bus on a map for the exact place. It works while the driver has the trip open.', 'To speak to the driver, select Call.'],
  ],

  '/school-admin': [
    ['Check the school each morning', 'Attendance this morning shows every class. A dashed square means the register is not taken yet.', 'Select a class to see who is away, or to remind its teacher on WhatsApp.', 'Then work through Waiting for you: lessons without a teacher, people asking to join and leave requests.'],
  ],
  '/school-admin/directory': [
    ['Admit a student', 'Under Students, select Admit student. Enter the student, the parent and which logins to create.', 'Copy the logins when they are shown. Passwords are not shown again.'],
    ['Find or correct a student', 'Search by name, number or parent and select the student.', 'Select Edit student to correct the details.'],
    ['Give someone a role', 'Under Staff, select the person to see their roles, classes and documents.', 'Select Change extra roles to make a teacher exam coordinator or academic coordinator.', 'For a sub admin, select Change permissions and choose what they manage. Nobody can change their own roles.'],
    ['Choose who teaches what', 'Open Teaching and select a class. Choose the class teacher, then a teacher for each subject.'],
    staffFiles,
  ],
  '/invites': [
    ['Share a join link', 'Open Students & staff, then Join requests, and select New link.', 'Choose who it is for, how long it works and how many people can use it.', 'Share it on WhatsApp or copy it.'],
    ['Approve people who joined', 'Compare their details with the school’s records and check the class or role.', 'Approve them. They can then sign in with the password they chose.'],
    ['Import a list', 'Download the template and keep its column names. Save your list as a CSV file.', 'Check the preview and correct any marked rows, then import.'],
  ],
  '/school-admin/academics': [
    ['Add classes and subjects', 'Open Classes and add the grade and section, for example 6 and B.', 'Add the subjects of the school.'],
    ['Set the bells and rooms', 'Open Bells & rooms and add a bell schedule with its days, periods and breaks.', 'Choose the schedule for each class, how many periods a week each subject gets, and shared rooms such as labs.'],
    ['Make a timetable', 'Open Class timetables and choose a class. Select a subject, then a period that says Place here. Not free means the teacher has another class.', 'Select a lesson to move, swap or remove it.', 'Your changes stay a draft until you select Publish. That updates all classes at once.'],
    ['Fill the empty periods for you', 'Place the lessons that need a fixed time first.', 'Select Fill empty periods, then Preview. Lessons already placed stay where they are.', 'See what could not be placed and why, select Add to Draft, and publish.'],
  ],
  '/school-admin/covers': [
    ['Find a cover teacher', 'Choose the day. Teachers on leave or marked absent show with their lessons.', 'The best free teacher is already chosen for each lesson. Change it if you like and select Assign.', 'Whoever covers the first period also takes the register.'],
  ],
  '/school-admin/exams': [
    ['Add an exam', 'Select Add an exam. Choose the class, subject and type, and enter the date, time, hall and marks.', 'The timetable shows one week. Two exams in the same hall at the same time are marked.', 'Select an exam to change it, open its marks or delete it.'],
  ],
  '/school-admin/hr': [
    ['Mark who is in', 'Under Staff today, select Mark in when someone arrives, Absent when they do not, and Mark out when they leave.', 'For another time or day, select Enter a time by hand.'],
    ['Answer leave requests', 'Requests show beside the staff list, with the days already used. Select Approve or Reject.', 'After you approve a teacher’s leave, select Arrange cover.'],
    ['Pay salaries', 'Save each person’s salary under Salaries & documents first.', 'Open Payroll and choose the month. Check the unpaid leave days and deductions, then create the payslips.', 'Mark payslips as paid after you send the money. To change an unpaid payslip, delete it and create it again.'],
    staffFiles,
  ],
  '/school-admin/fees': [
    ['Collect a fee', 'Find the student under Overdue or Due soon and select Collect.', 'Enter the amount and how it was paid, then save it once.', 'Give the family the receipt.'],
    ['Remind parents', 'Choose the students, then how to remind them.', 'Check the amounts and send.'],
    ['Add a new fee', 'Open the list of fees and select the button to add one.', 'Enter its name, amount and due date, and choose who pays it.'],
  ],
  '/school-admin/expenses': [
    ['Save a bill', 'Select Add expense. Enter what it was for, the amount, the date and who was paid.', 'The total for the month is at the top. Select a category to see only its bills.'],
  ],
  '/school-admin/inventory': [
    ['Keep the stock right', 'Select Add item. Enter the item, its code, how many there are and the number at which to order more.', 'Change the number when things arrive or are given out.', 'Items that are running low show at the top. You can print that list.'],
  ],
  '/school-admin/transport': [
    ['Add a bus route', 'Select Add a route. Enter the name, number plate and the stops in order.', 'Choose the driver. They then see the route on their own phone.', 'Add each student with the stop where they get on and off.'],
    ['Follow a bus', 'Select the route. You see whether it is running and where it was last seen. This comes from the driver’s phone.'],
  ],
  '/school-admin/announcements': [
    ['Send an announcement', 'Write a title and message, and choose the type.', 'Choose who it is for. For one class only, choose the class too.', 'You can set a day after which it stops showing. Then select Send.'],
  ],
  '/school-admin/ai-safety': [
    ['Act on an alert', 'An alert means that a student wrote something worrying. Speak to them, call the parent if needed, then select Mark as checked and write what was done.', 'If a child may be in danger, call 1098 or 112.'],
    ['Record consent from a paper form', 'Choose the class, tick each student whose signed form you have, and select Record signed forms.', 'Parents can also agree in their own login, under AI helper. If a parent says no there, only they can change it.'],
  ],
  '/school-admin/ai-usage': [
    ['Check the yearly limit', 'The top shows your AI package, how much of it is used, and whether it will last the year.', 'To get more, speak to Schoster.'],
    ['Compare classes', 'Choose a period. Select a class to see its use over time, by subject and by topic.'],
    ['Turn AI help on or off for a class', 'In the Classes list, use the AI help box in the row of the class.', 'When it is off, students in that class cannot ask the AI helper.'],
    ['Limit questions for each student', 'Next to Daily limit for each student, select Change. Enter how many questions a student can ask in a day.', 'It counts all subjects together and starts again at midnight.'],
    ['Limit the credits of a class', 'In the Classes list, select Set a limit in the row of the class.', 'Enter how many credits the class can use in a year. A class without a limit shares the credits of the school.'],
  ],

  '/class-teacher': [
    ['See your class', 'The top shows how many are at school today and who is away.', 'Search for a student and select them to see everything about them.', 'Parents who want to meet and students who want to join show here too.'],
  ],
  '/class-teacher/my-class': [
    ['Open a student’s page', 'On My class, select the student.', 'You see their attendance, average mark, conduct and parent meetings. Select the phone number to call the parent.'],
  ],
  '/class-teacher/timetable': [
    ['Change a lesson', 'Select a subject, then a period that says Place here. Select a lesson to move, swap or remove it.', 'Your changes are a draft. The school admin or academic coordinator publishes them.'],
  ],
  '/class-teacher/attendance': [
    ['Take the register', 'The teacher of the first period takes it. If that teacher is away, you can do it here.', 'Mark who is absent, late or excused. Everyone else is present.', 'Save the register. Parents can see it straight away.'],
    ['Correct a mistake', 'Open the same register again, change it and save. The new version replaces the old one.'],
  ],
  '/class-teacher/broadcasts': [
    ['Write to all parents of your class', 'Write a title and a message. Do not name single students, because every parent of the class reads it.', 'Select Send.'],
  ],
  '/class-teacher/behavior': [
    ['Rate a student', 'Choose the student, what it is for and 1 to 5 stars.', 'Write what you saw and save. The parent sees it at once.'],
  ],
  '/class-teacher/ai-help': [
    ['Check an alert or a report', 'An alert means that a student wrote something worrying. Speak to them first, then select Mark as checked and write what was done.', 'Messages about abuse go to the school admin only.'],
    ['Stop AI help for one student', 'Choose the subject and untick the student. It counts for that subject only.', 'Tick the student again when they may use it.'],
  ],
  '/class-teacher/pta': [
    ['Answer a parent', 'Select Confirm to agree to the time, or Other time to suggest a new one.'],
    ['Write down what you agreed', 'After the meeting, select Done, add notes. The parent’s child keeps these notes on their page.'],
  ],

  '/subject-teacher': [
    ['Start your day', 'Today lists your lessons. Select Register when you have the first period of a class.', 'Open a class to see its students, homework, marks and chapters.'],
  ],
  '/subject-teacher/exams': [
    ['Add a test', 'Choose the class and subject, a name, the date and the marks.', 'Add sections such as 1-mark and 5-mark questions to see later where students lose marks.'],
  ],
  '/subject-teacher/homework': [
    ['Give homework', 'Select Give homework. Choose the class and subject, describe the work and set the due date.', 'Enter marks if you want to grade it, or leave them empty.'],
    ['Check homework', 'Open the homework to see who handed it in, who was late and who did not.', 'Select a student, read their work and write marks or feedback.', 'To let them correct it, write what to fix and select Send back to correct.'],
  ],
  '/subject-teacher/marks': [
    ['Enter marks', 'Choose the exam. Type the marks, or paste them from Excel. Press Enter to go to the next student.', 'Tick Absent for anyone who missed it. They do not count in the average.', 'Select Save draft. Only staff see a draft.'],
    ['Publish marks', 'Check the totals, then select Publish marks. Students and parents see them straight away.', 'To fix a mistake, change the marks and save again, or select Unpublish to hide them all.'],
  ],
  '/subject-teacher/ai-paper': [
    ['Make a question paper', 'Enter a name, the class and subject, the chapters and the total marks.', 'Write your questions in sections. The page adds up the marks for you.', 'Select Print or save as PDF. Papers are kept in this browser only, so save a PDF.'],
  ],
  '/subject-teacher/doubts': [['Answer a question', 'The oldest question is first. Select it and read it.', 'Write your answer and select Send answer. The student sees it at once.']],
  '/subject-teacher/syllabus': [
    ['Keep track of chapters', 'Choose the class and subject, and add a chapter with the day to finish it.', 'Select Mark as done when the chapter is finished. Late chapters are marked.'],
  ],
  '/subject-teacher/knowledge': [
    ['Give the AI helper your notes', 'Select Add notes. Choose the class and subject, then type your notes or upload a PDF.', 'Select Start using. The AI helper then answers students from these notes first.'],
    ['See what students ask', 'The page lists the questions of the last days. Answer the ones your notes do not cover.'],
  ],
  '/subject-teacher/ai-usage': [
    ['See what to teach again', 'Choose the class and subject and a period. Asked about most shows the topics students find hard.', 'Select a student to see their own questions by topic.'],
  ],

  '/student': [['Plan your day', 'The top shows your lesson now and what comes next.', 'Below are your homework and goals. Type a question to ask the AI helper.']],
  '/student/homework': [
    ['Hand in homework', 'Select the homework and read what to do.', 'Type your answer or add up to 5 photos or PDF files, then select Hand in.', 'You can change it until your teacher checks it. Late work is marked late.'],
    ['Correct your work', 'Work to correct is at the top. Read what your teacher says, select Correct it and send it again.'],
  ],
  '/student/progress': [['Read your marks', 'Choose a subject. The line shows your last tests, with your goal.', 'By kind of question shows where you lose marks. Amber bars need practice.']],
  '/student/goals': [['Set a goal', 'Select Set a goal beside a subject and type the percent you want.', 'The gold line is your goal. The page shows the easiest marks to win back.']],
  '/student/ai-notes': [['Read your notes', 'Choose a subject. Each note has a short summary, words to remember and steps.', 'If there are no notes, ask the AI helper to explain the lesson.']],
  '/student/doubts': [['Ask your teacher', 'Choose the subject and chapter, and write your question.', 'The answer shows under Your questions.']],
  '/student/ai-doubts': [
    ['Start using the AI helper', 'A parent must agree first, in their login or on a form at school. Then read the notice and select I understand.', 'If an answer is wrong or makes you uncomfortable, select Report.'],
    ['Ask the AI helper', 'Choose the subject and type your question. Answers come from your teacher’s notes first.', 'Ask for practice questions, or select Send to my teacher if you are not sure about an answer.', 'The page shows how many questions you have left today. The count starts again at midnight.'],
  ],
  '/student/library': [['Find a book', 'Search the school library. The page shows if a copy is on the shelf.', 'Books you have show the day to bring them back.']],

  '/van-driver': [
    ['Drive a trip', 'Before you drive, select Start morning pickup or Start afternoon drop. Allow location when the phone asks.', 'At each stop, while parked, select the large button. The next stop and its children show.', 'Finish the trip at the last stop. Parents see the bus only while this page is open.'],
  ],
  '/van-driver/notices': [['Read notices', 'Messages from the school show here. Urgent ones are at the top. Read them while parked.']],
};
