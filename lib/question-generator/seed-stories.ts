export interface SeedStory {
  text: string;
  mcqs: Array<{
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }>;
}

import { EXTRA_STORIES_PART2 } from './seed-stories-part2';
import { EXTRA_STORIES_PART3 } from './seed-stories-part3';
import { EXTRA_STORIES_PART4 } from './seed-stories-part4';

// 150 unique medium-level, clear stories (65-85 words each, ~30 seconds spoken audio)
const BASE_STORIES: SeedStory[] = [
  {
    text: 'During her summer internship at a software company in Pune, Ananya felt confused by the technical words used in morning meetings. Instead of staying quiet, she wrote down every new term in a notebook and asked her mentor, Rajesh, to explain them after lunch. Within two weeks, she understood the whole workflow and even spotted a small billing bug. Her manager praised her curiosity and invited her for a full-time interview.',
    mcqs: [
      {
        question: 'Where did Ananya complete her summer internship?',
        options: [
          'At a software company in Pune',
          'At a regional hospital',
          'At a commercial bank',
          'At a university library',
        ],
        correctIndex: 0,
        explanation: 'Ananya interned at a software company in Pune.',
      },
      {
        question: 'What did Ananya do with the new technical words?',
        options: [
          'She ignored them',
          'She wrote them down and asked her mentor Rajesh',
          'She searched them only at night',
          'She asked to change teams',
        ],
        correctIndex: 1,
        explanation:
          'She wrote down every new term in a notebook and asked her mentor Rajesh.',
      },
      {
        question: 'What did Ananya spot two weeks later?',
        options: [
          'A broken printer',
          'A small billing bug',
          'A missing laptop',
          'A late delivery',
        ],
        correctIndex: 1,
        explanation: 'She spotted a small billing bug.',
      },
    ],
  },
  {
    text: 'Karthik was a good programmer, yet he feared speaking in front of big crowds. When his college robotics club needed a speaker for a science fair, Karthik agreed to help. Every evening for a week, he recorded himself practicing his five-minute talk. Watching the videos showed him that he spoke too fast when nervous. On the event day, the screen flickered off midway, but Karthik stayed calm and explained the robot with hand gestures. The club won second prize.',
    mcqs: [
      {
        question: 'Why did Karthik practice with video recordings?',
        options: [
          'To post them online',
          'To prepare for his five-minute science fair talk',
          'To test a new phone camera',
          'To help his younger brother',
        ],
        correctIndex: 1,
        explanation: 'He practiced his five-minute talk for the science fair.',
      },
      {
        question: 'What habit did Karthik notice in his practice videos?',
        options: [
          'He spoke too softly',
          'He spoke too fast when nervous',
          'He forgot the robot name',
          'He looked at the floor',
        ],
        correctIndex: 1,
        explanation: 'He noticed that he spoke too fast when nervous.',
      },
      {
        question: 'What prize did the robotics club win?',
        options: ['First prize', 'Second prize', 'Third prize', 'No prize'],
        correctIndex: 1,
        explanation: 'The club won second prize.',
      },
    ],
  },
  {
    text: 'Meera worked at a parcel delivery office where heavy rain blocked a coastal road one Thursday. Forty packages were delayed, and the team worried about angry phone calls. Meera suggested sending a polite text message early to explain the rain delay and share new delivery times. Within an hour, the messages went out. As a result, complaint calls dropped by half, and several customers even replied with thank-you notes.',
    mcqs: [
      {
        question: 'What caused the forty packages to be delayed?',
        options: [
          'A power outage',
          'Heavy rain blocking a coastal road',
          'A broken delivery truck',
          'Wrong addresses',
        ],
        correctIndex: 1,
        explanation: 'Heavy rain blocked a coastal road on Thursday.',
      },
      {
        question: 'What idea did Meera suggest to the team?',
        options: [
          'Closing the office early',
          'Sending a polite text message early with new delivery times',
          'Giving free gifts',
          'Calling every customer at night',
        ],
        correctIndex: 1,
        explanation:
          'She suggested sending a polite text message early with new delivery times.',
      },
      {
        question: 'What happened to complaint calls afterward?',
        options: [
          'They doubled',
          'They dropped by half',
          'They stayed the same',
          'They stopped for a week',
        ],
        correctIndex: 1,
        explanation: 'Complaint calls dropped by half.',
      },
    ],
  },
  {
    text: 'Every morning, Vikram walked past a small neighborhood bakery on his way to the train station. One day, he saw a note on the glass door asking for help with a stock list. Vikram liked working with numbers, so he offered to help the owner, Mrs. Deshmukh. Over one weekend, he made a simple chart that showed which items were running low. The bakery saved money and wasted far less food.',
    mcqs: [
      {
        question: 'How did Vikram find out the bakery needed help?',
        options: [
          'From a friend at school',
          'From a note on the glass door',
          'From a newspaper ad',
          'From a phone call',
        ],
        correctIndex: 1,
        explanation: 'He saw a note on the glass door asking for help.',
      },
      {
        question: 'What did Vikram’s chart show?',
        options: [
          'Staff holidays',
          'Which items were running low',
          'Train arrival times',
          'Electricity bills',
        ],
        correctIndex: 1,
        explanation: 'His chart showed which items were running low.',
      },
      {
        question: 'What was the benefit for the bakery?',
        options: [
          'It opened two new shops',
          'It saved money and wasted less food',
          'It sold only bread',
          'It hired ten bakers',
        ],
        correctIndex: 1,
        explanation: 'The bakery saved money and wasted far less food.',
      },
    ],
  },
  {
    text: 'Priya and her three classmates had six weeks to build a college carpool website. In the second week, the team argued because two members wanted fancy map colors while the others wanted safe ride matching first. Priya called a short meeting where everyone wrote their main goals on paper notes. They agreed to finish safe ride matching first and add colors in week five. Working together calmly helped them win the best project award.',
    mcqs: [
      {
        question: 'How many weeks did Priya’s team have for the project?',
        options: ['Two weeks', 'Four weeks', 'Six weeks', 'Eight weeks'],
        correctIndex: 2,
        explanation: 'They had six weeks to build the carpool website.',
      },
      {
        question: 'What did the team decide to finish first?',
        options: [
          'Fancy map colors',
          'Safe ride matching',
          'A mobile game',
          'Printed posters',
        ],
        correctIndex: 1,
        explanation: 'They agreed to finish safe ride matching first.',
      },
      {
        question: 'When did they plan to add the colors?',
        options: ['Week one', 'Week two', 'Week five', 'Week six'],
        correctIndex: 2,
        explanation: 'They agreed to add colors in week five.',
      },
    ],
  },
  {
    text: 'Rohan started his first office job in Bengaluru and wanted to impress everyone. During his first month, he said yes to every extra task people offered him. Soon he worked late every night and nearly missed an important report deadline. The next morning, Rohan spoke honestly with his manager, Kavita. She taught him how to count his work hours and say no politely when busy. After that, Rohan finished every report on time.',
    mcqs: [
      {
        question: 'Why did Rohan nearly miss his report deadline?',
        options: [
          'He took too many holidays',
          'He said yes to every extra task',
          'His laptop broke',
          'He arrived late',
        ],
        correctIndex: 1,
        explanation: 'He said yes to every extra task people offered him.',
      },
      {
        question: 'Who helped Rohan manage his workload?',
        options: [
          'His college friend',
          'His manager, Kavita',
          'A new client',
          'His neighbor',
        ],
        correctIndex: 1,
        explanation: 'His manager, Kavita, helped him.',
      },
      {
        question: 'What did Kavita teach Rohan to do when busy?',
        options: [
          'Work on weekends',
          'Say no politely',
          'Ignore emails',
          'Switch teams',
        ],
        correctIndex: 1,
        explanation: 'She taught him to say no politely when busy.',
      },
    ],
  },
  {
    text: 'Divya taught basic computer skills to twelve older adults at a community hall every Saturday. On the first day, her notes had hard technical words that confused the class. The next week, she used simple everyday examples, comparing a web browser to a TV channel guide and passwords to locked house keys. Everyone smiled and understood right away. By the end of the month, every student made a video call to family abroad.',
    mcqs: [
      {
        question: 'Who attended Divya’s Saturday computer class?',
        options: [
          'High school students',
          'Twelve older adults',
          'Office managers',
          'School teachers',
        ],
        correctIndex: 1,
        explanation: 'Twelve older adults attended her Saturday class.',
      },
      {
        question: 'What did Divya compare a web browser to?',
        options: [
          'A locked house key',
          'A TV channel guide',
          'A library book',
          'A train ticket',
        ],
        correctIndex: 1,
        explanation: 'She compared a web browser to a TV channel guide.',
      },
      {
        question: 'What could every student do by the end of the month?',
        options: [
          'Build a website',
          'Make a video call to family abroad',
          'Repair laptops',
          'Write code',
        ],
        correctIndex: 1,
        explanation: 'Every student made a video call to family abroad.',
      },
    ],
  },
  {
    text: 'Arjun hurt his ankle playing football and had to rest at home for three weeks. Instead of wasting time, he made a daily plan to improve his English speaking. Each morning at nine, he read two short news stories aloud to practice clear pronunciation. In the afternoon, he listened to radio talks and summed them up in five spoken sentences. When job interviews arrived in October, Arjun spoke smoothly and cleared the round easily.',
    mcqs: [
      {
        question: 'Why did Arjun stay home for three weeks?',
        options: [
          'He had a fever',
          'He hurt his ankle playing football',
          'His college was closed',
          'It was summer break',
        ],
        correctIndex: 1,
        explanation: 'He hurt his ankle playing football.',
      },
      {
        question: 'What did Arjun read aloud every morning at nine?',
        options: [
          'Two short news stories',
          'Science textbooks',
          'Poetry books',
          'Email messages',
        ],
        correctIndex: 0,
        explanation: 'He read two short news stories aloud every morning.',
      },
      {
        question: 'When did Arjun’s job interviews take place?',
        options: ['In May', 'In July', 'In October', 'In December'],
        correctIndex: 2,
        explanation: 'His job interviews arrived in October.',
      },
    ],
  },
  {
    text: 'Sneha noticed hundreds of empty plastic water bottles left behind after college sports games. Instead of only complaining, she asked three hundred students why they did not carry reusable bottles. Most students said there were no clean water taps near the sports field. Sneha shared this simple finding with the college principal. Before the next tournament, the college placed four water refill stations near the field, cutting plastic waste by eighty percent.',
    mcqs: [
      {
        question: 'What problem did Sneha notice after sports games?',
        options: [
          'Broken chairs',
          'Hundreds of empty plastic water bottles',
          'Muddy pathways',
          'Noisy speakers',
        ],
        correctIndex: 1,
        explanation:
          'She noticed hundreds of empty plastic water bottles left behind.',
      },
      {
        question: 'Why did students avoid carrying reusable bottles?',
        options: [
          'They were too heavy',
          'There were no clean water taps near the sports field',
          'The bottles were expensive',
          'Coaches banned them',
        ],
        correctIndex: 1,
        explanation: 'There were no clean water taps near the sports field.',
      },
      {
        question: 'How many water refill stations did the college add?',
        options: ['Two', 'Four', 'Six', 'Ten'],
        correctIndex: 1,
        explanation: 'The college placed four water refill stations near the field.',
      },
    ],
  },
  {
    text: 'Nikhil worked at the college computer helpdesk supporting students with campus Wi-Fi. One Monday morning, a system update logged hundreds of students out right before online exams. The phone rang nonstop with worried callers. Nikhil stayed calm and noticed everyone was stuck on the exact same password screen. He wrote a four-line picture guide and pinned it on the main login page. Within thirty minutes, the rush cleared and everyone entered their exam on time.',
    mcqs: [
      {
        question: 'What happened on Monday morning before the online exams?',
        options: [
          'The internet cable broke',
          'A system update logged hundreds of students out',
          'The exam was canceled',
          'The electricity went out',
        ],
        correctIndex: 1,
        explanation: 'A system update logged hundreds of students out.',
      },
      {
        question: 'Where did Nikhil pin his four-line picture guide?',
        options: [
          'On the library door',
          'On the main login page',
          'In the cafeteria',
          'On a notice board',
        ],
        correctIndex: 1,
        explanation: 'He pinned it on the main login page.',
      },
      {
        question: 'How long did it take for the rush to clear?',
        options: ['Five minutes', 'Thirty minutes', 'Two hours', 'All day'],
        correctIndex: 1,
        explanation: 'Within thirty minutes, the rush cleared.',
      },
    ],
  },
  {
    text: 'Tanvi joined her first online coding contest with three teammates from different cities. For the first two hours, everyone worked on separate ideas and nothing fit together. Tanvi suggested stopping for fifteen minutes to agree on one simple app idea and draw three screens together. After that, they split the work clearly and talked on short five-minute calls whenever stuck. Their weather app for bicycle riders worked great and won the Best Teamwork prize.',
    mcqs: [
      {
        question: 'Why were the first two hours confusing for Tanvi’s team?',
        options: [
          'The website crashed',
          'Everyone worked on separate ideas',
          'Two teammates left early',
          'Their laptops had low battery',
        ],
        correctIndex: 1,
        explanation: 'Everyone worked on separate ideas and nothing fit together.',
      },
      {
        question: 'Who was their weather app made for?',
        options: ['Bus drivers', 'Bicycle riders', 'Farmers', 'Pilots'],
        correctIndex: 1,
        explanation: 'They built a weather app for bicycle riders.',
      },
      {
        question: 'What prize did the team win?',
        options: [
          'Best Teamwork prize',
          'Fastest Coder prize',
          'Best Art prize',
          'First Overall prize',
        ],
        correctIndex: 0,
        explanation: 'They won the Best Teamwork prize.',
      },
    ],
  },
  {
    text: 'Deepak used to write very long emails full of technical terms when updating his clients. One day, his manager explained that busy clients prefer short updates that highlight the main decision first. Deepak changed his style: he put a two-line summary at the top, three bullet points in the middle, and extra notes at the bottom. On his very next email, the client approved the plan in twenty minutes instead of three days.',
    mcqs: [
      {
        question: 'What was wrong with Deepak’s old emails?',
        options: [
          'They had spelling mistakes',
          'They were very long and full of technical terms',
          'They were sent too late',
          'They had no subject',
        ],
        correctIndex: 1,
        explanation: 'His old emails were very long and full of technical terms.',
      },
      {
        question: 'What did Deepak put at the top of his new emails?',
        options: [
          'A long table',
          'A two-line summary',
          'A greeting card',
          'An invoice',
        ],
        correctIndex: 1,
        explanation: 'He put a two-line summary at the top.',
      },
      {
        question: 'How fast did the client reply to the new email?',
        options: [
          'In twenty minutes',
          'In three days',
          'In one week',
          'In two hours',
        ],
        correctIndex: 0,
        explanation: 'The client approved the plan in twenty minutes.',
      },
    ],
  },
  {
    text: 'Ritika had to lead a live software demo when her senior teammate fell sick an hour before the call. She felt nervous, so she tested every button ten minutes early. During the call, a client asked a hard question about file limits that Ritika did not know. Instead of guessing, she smiled and promised to check with the engineering team. Two hours later, she emailed the exact answer, earning praise from the client.',
    mcqs: [
      {
        question: 'Why did Ritika lead the demo unexpectedly?',
        options: [
          'Her senior teammate fell sick',
          'She asked to host it',
          'The manager was on holiday',
          'The client requested her',
        ],
        correctIndex: 0,
        explanation: 'Her senior teammate fell sick an hour before the call.',
      },
      {
        question: 'What did Ritika do when she did not know the client’s question?',
        options: [
          'She guessed a number',
          'She promised to check with the engineering team',
          'She ended the call',
          'She skipped it',
        ],
        correctIndex: 1,
        explanation:
          'Instead of guessing, she promised to check with the engineering team.',
      },
      {
        question: 'When did Ritika email the exact answer?',
        options: [
          'Two hours later',
          'Two days later',
          'Next Monday',
          'In ten minutes',
        ],
        correctIndex: 0,
        explanation: 'Two hours later, she emailed the exact answer.',
      },
    ],
  },
  {
    text: 'Suresh noticed that new interns in his office spent four full days setting up their laptops because instructions were scattered across old messages. He spent two afternoons writing one clear, step-by-step setup guide with helpful screenshots. Then he asked the newest intern to test the guide from start to finish and fixed two confusing lines she found. Afterward, laptop setup time dropped from four days to under three hours.',
    mcqs: [
      {
        question: 'Why did interns spend four days setting up their laptops?',
        options: [
          'The internet was slow',
          'Instructions were scattered across old messages',
          'Laptops were outdated',
          'No mentors were around',
        ],
        correctIndex: 1,
        explanation: 'Instructions were scattered across old messages.',
      },
      {
        question: 'Who tested Suresh’s new guide from start to finish?',
        options: [
          'The office manager',
          'The newest intern',
          'A visiting client',
          'Suresh’s brother',
        ],
        correctIndex: 1,
        explanation: 'He asked the newest intern to test the guide.',
      },
      {
        question: 'How fast did setup become after the new guide?',
        options: [
          'Under three hours',
          'Two days',
          'One week',
          'Six hours',
        ],
        correctIndex: 0,
        explanation: 'Setup time dropped from four days to under three hours.',
      },
    ],
  },
  {
    text: 'Lakshmi ran a small student bookshop on campus where used textbooks were not selling well. New students worried about buying the wrong book edition for their classes. Lakshmi talked to teachers and posted an approved book list right above the used shelves. She also put bright green stickers on books that matched the current syllabus. Within two weeks, used book sales doubled and students saved a lot of money.',
    mcqs: [
      {
        question: 'Why were new students hesitant to buy used textbooks?',
        options: [
          'The books were torn',
          'They worried about buying the wrong edition',
          'The shop was far away',
          'Teachers banned used books',
        ],
        correctIndex: 1,
        explanation: 'They worried about buying the wrong book edition.',
      },
      {
        question: 'What color stickers did Lakshmi put on matching books?',
        options: ['Red', 'Blue', 'Bright green', 'Yellow'],
        correctIndex: 2,
        explanation: 'She put bright green stickers on matching books.',
      },
      {
        question: 'What happened to used book sales in two weeks?',
        options: ['They doubled', 'They dropped', 'They stayed flat', 'They stopped'],
        correctIndex: 0,
        explanation: 'Used book sales doubled within two weeks.',
      },
    ],
  },
  {
    text: 'Aditya enjoyed taking photos at college events and was asked to cover the annual science exhibition. He realized that nice photos alone were not enough, because viewers also wanted to know what each project did. Carrying a small notepad, he talked to each student inventor for one minute and wrote two-line captions under every photo. Local newspapers liked the clear stories and printed three of his photos.',
    mcqs: [
      {
        question: 'What event did Aditya photograph?',
        options: [
          'A sports tournament',
          'The annual science exhibition',
          'A music concert',
          'A graduation dinner',
        ],
        correctIndex: 1,
        explanation: 'He covered the annual science exhibition.',
      },
      {
        question: 'How long did Aditya talk to each student inventor?',
        options: ['Ten seconds', 'One minute', 'Ten minutes', 'Half an hour'],
        correctIndex: 1,
        explanation: 'He talked to each student inventor for one minute.',
      },
      {
        question: 'How many of his photos did local newspapers print?',
        options: ['One', 'Two', 'Three', 'Five'],
        correctIndex: 2,
        explanation: 'Local newspapers printed three of his photos.',
      },
    ],
  },
  {
    text: 'Pooja had an important online interview scheduled for seven in the evening. Because street traffic outside her window was noisy at that hour, she tested her microphone with a friend a day earlier. They noticed the laptop mic picked up car horns clearly. Pooja borrowed a simple wired headset and moved her table to a quiet inner corner of the room. During the real interview, the manager praised her crystal-clear voice.',
    mcqs: [
      {
        question: 'Why did Pooja test her microphone a day early?',
        options: [
          'She bought a new laptop',
          'Street traffic outside her window was noisy',
          'The interviewer asked her to',
          'Her friend wanted to chat',
        ],
        correctIndex: 1,
        explanation: 'Street traffic outside her window was noisy in the evening.',
      },
      {
        question: 'What did Pooja borrow for the interview?',
        options: [
          'A new camera',
          'A simple wired headset',
          'A desk lamp',
          'A tablet',
        ],
        correctIndex: 1,
        explanation: 'She borrowed a simple wired headset.',
      },
      {
        question: 'Where did Pooja move her table?',
        options: [
          'To the balcony',
          'To a quiet inner corner of the room',
          'To a coffee shop',
          'To the kitchen',
        ],
        correctIndex: 1,
        explanation: 'She moved her table to a quiet inner corner of the room.',
      },
    ],
  },
  {
    text: 'Manish interned with a city water office checking meter readings from twenty apartment buildings. One building showed heavy water use between two and four every morning when residents were asleep. Instead of guessing, Manish visited the building with a plumber and checked the underground tank. They found a broken valve silently leaking water into a drain all night. Fixing that small part saved forty thousand liters of water every month.',
    mcqs: [
      {
        question: 'When did the apartment building show heavy water use?',
        options: [
          'At noon',
          'Between two and four in the morning',
          'At six in the evening',
          'On Sunday afternoons',
        ],
        correctIndex: 1,
        explanation: 'It showed heavy water use between two and four every morning.',
      },
      {
        question: 'What caused the overnight water loss?',
        options: [
          'Open garden taps',
          'A broken valve in the underground tank',
          'Car washing',
          'A faulty meter',
        ],
        correctIndex: 1,
        explanation: 'A broken valve was silently leaking water into a drain.',
      },
      {
        question: 'How much water was saved each month after fixing it?',
        options: [
          'Four hundred liters',
          'Four thousand liters',
          'Forty thousand liters',
          'Four million liters',
        ],
        correctIndex: 2,
        explanation: 'Fixing it saved forty thousand liters of water every month.',
      },
    ],
  },
  {
    text: 'Shreya was chosen to host an alumni talk with three senior engineers at her college. She worried that students might feel shy and sit quietly during the question time. To prepare, she read about each guest’s career and wrote five backup questions on cards. When the hall went quiet after the speeches, Shreya smiled and asked her first prepared question. That broke the ice, and soon many students lined up to ask questions too.',
    mcqs: [
      {
        question: 'What worried Shreya before hosting the alumni talk?',
        options: [
          'Guests arriving late',
          'Students feeling shy during question time',
          'Broken microphones',
          'A small audience',
        ],
        correctIndex: 1,
        explanation: 'She worried students might feel shy during question time.',
      },
      {
        question: 'How many backup questions did Shreya write on cards?',
        options: ['Two', 'Three', 'Five', 'Ten'],
        correctIndex: 2,
        explanation: 'She wrote five backup questions on cards.',
      },
      {
        question: 'What happened after Shreya asked her first question?',
        options: [
          'The event ended early',
          'Many students lined up to ask questions',
          'The guests left',
          'Everyone stayed silent',
        ],
        correctIndex: 1,
        explanation: 'Many students lined up to ask questions too.',
      },
    ],
  },
  {
    text: 'Raghav started an evening speaking club for seven classmates who wanted to improve their English. At first, everyone felt shy about making grammar mistakes in front of friends. Raghav made a friendly rule: nobody would interrupt a speaker, and listeners would share one good point and one gentle tip afterward. Within three weeks, even the quietest members spoke comfortably for a full minute, and everyone passed their campus test.',
    mcqs: [
      {
        question: 'How many classmates joined Raghav’s speaking club?',
        options: ['Three', 'Five', 'Seven', 'Twelve'],
        correctIndex: 2,
        explanation: 'Seven classmates joined Raghav’s evening speaking club.',
      },
      {
        question: 'What rule did Raghav set for listeners?',
        options: [
          'Correct mistakes immediately',
          'Do not interrupt; share one good point and one gentle tip',
          'Write long essays',
          'Only speak in pairs',
        ],
        correctIndex: 1,
        explanation:
          'Nobody interrupted, and listeners shared one good point and one gentle tip.',
      },
      {
        question: 'How did the club members perform in their campus test?',
        options: [
          'Half passed',
          'Everyone passed',
          'Only Raghav passed',
          'They skipped the test',
        ],
        correctIndex: 1,
        explanation: 'Everyone passed their campus test.',
      },
    ],
  },
  {
    text: 'Neha worked at an online shopping company and noticed many older shoppers left the checkout page without paying. Watching test videos, she saw the address form erased everything whenever someone typed an extra space after their postal code. Neha reported the bug clearly and suggested removing extra spaces automatically. The web team fixed it the same afternoon, and completed orders jumped by twelve percent that week.',
    mcqs: [
      {
        question: 'Where did older shoppers leave the website?',
        options: [
          'On the home page',
          'At the checkout address page',
          'On the login screen',
          'On the product page',
        ],
        correctIndex: 1,
        explanation: 'They left the checkout page without paying.',
      },
      {
        question: 'What caused the address form to erase everything?',
        options: [
          'An extra space after the postal code',
          'Clicking too fast',
          'Using a mobile phone',
          'Capital letters',
        ],
        correctIndex: 0,
        explanation: 'Typing an extra space after the postal code erased the form.',
      },
      {
        question: 'By how much did completed orders rise that week?',
        options: ['Two percent', 'Twelve percent', 'Twenty percent', 'Fifty percent'],
        correctIndex: 1,
        explanation: 'Completed orders jumped by twelve percent.',
      },
    ],
  },
  {
    text: 'Pranav cycled to college every morning, but monsoon rains left deep holes along his road. Instead of just complaining, he took clear photos of the worst spots with street names and sent them through the city’s repair app. Several classmates liked his idea and sent photos too. Within two weeks, city road workers repaired six dangerous stretches before exams began.',
    mcqs: [
      {
        question: 'What problem did Pranav face on his cycle ride?',
        options: [
          'Heavy traffic',
          'Deep road holes caused by monsoon rains',
          'No cycle parking',
          'Closed gates',
        ],
        correctIndex: 1,
        explanation: 'Monsoon rains left deep holes along his road.',
      },
      {
        question: 'How did Pranav report the road damage?',
        options: [
          'By calling the police',
          'By sending photos with street names through the city repair app',
          'By writing a letter',
          'By talking to his teacher',
        ],
        correctIndex: 1,
        explanation:
          'He sent clear photos with street names through the city’s repair app.',
      },
      {
        question: 'How many road stretches were repaired before exams?',
        options: ['Two', 'Four', 'Six', 'Ten'],
        correctIndex: 2,
        explanation: 'City workers repaired six dangerous stretches.',
      },
    ],
  },
  {
    text: 'Kavya helped organize her college’s annual blood donation camp. In past years, students waited in long lines for forty-five minutes because forms were filled by hand at one desk. Kavya and two friends made a simple QR code poster so students could book a ten-minute slot ahead of time. Waiting time dropped to under ten minutes, and total donations grew by thirty-five percent.',
    mcqs: [
      {
        question: 'Why did students wait forty-five minutes in past years?',
        options: [
          'Doctors arrived late',
          'Forms were filled by hand at one desk',
          'The room was too small',
          'There were no chairs',
        ],
        correctIndex: 1,
        explanation: 'Forms were filled by hand at one desk.',
      },
      {
        question: 'What did Kavya and her friends use to speed up booking?',
        options: [
          'A phone hotline',
          'A simple QR code poster for ten-minute slots',
          'Paper tickets',
          'Email lists',
        ],
        correctIndex: 1,
        explanation: 'They made a simple QR code poster to book ten-minute slots.',
      },
      {
        question: 'How much did waiting time drop to?',
        options: [
          'Under ten minutes',
          'Twenty minutes',
          'Thirty minutes',
          'Five seconds',
        ],
        correctIndex: 0,
        explanation: 'Waiting time dropped to under ten minutes.',
      },
    ],
  },
  {
    text: 'Harish joined a software team whose members lived in India, Germany, and Singapore. Because everyone worked in different time zones, important decisions made in busy group chats were often missed. Harish suggested writing a short three-line summary each evening in a shared note. Teammates loved reading the note in two minutes every morning with their coffee, and missed updates dropped to zero.',
    mcqs: [
      {
        question: 'Why were decisions missed in Harish’s team?',
        options: [
          'People forgot to log in',
          'Teammates lived in different time zones',
          'The chat app broke',
          'Meetings were too long',
        ],
        correctIndex: 1,
        explanation: 'Teammates worked in different time zones.',
      },
      {
        question: 'How long was Harish’s evening summary note?',
        options: ['One word', 'Three lines', 'Two pages', 'Ten paragraphs'],
        correctIndex: 1,
        explanation: 'He suggested writing a short three-line summary each evening.',
      },
      {
        question: 'How long did it take teammates to read the note each morning?',
        options: ['Two minutes', 'Twenty minutes', 'One hour', 'Ten minutes'],
        correctIndex: 0,
        explanation: 'Teammates read the note in two minutes every morning.',
      },
    ],
  },
  {
    text: 'Aarthi worked at a neighborhood health clinic where many patients forgot their follow-up visits. Nurses spent two hours every afternoon calling people, and many calls went unanswered. Aarthi noticed that most patients replied quickly to short text messages. She set up an automatic friendly text reminder sent one day before each appointment. Within a month, missed visits dropped by forty percent.',
    mcqs: [
      {
        question: 'How long did nurses spend calling patients each afternoon?',
        options: ['Ten minutes', 'Thirty minutes', 'Two hours', 'Five hours'],
        correctIndex: 2,
        explanation: 'Nurses spent two hours every afternoon calling people.',
      },
      {
        question: 'When were the automatic text reminders sent?',
        options: [
          'One week before',
          'One day before each appointment',
          'One hour before',
          'After the visit',
        ],
        correctIndex: 1,
        explanation: 'They were sent one day before each appointment.',
      },
      {
        question: 'By how much did missed visits drop in a month?',
        options: [
          'Ten percent',
          'Twenty percent',
          'Forty percent',
          'Eighty percent',
        ],
        correctIndex: 2,
        explanation: 'Missed visits dropped by forty percent.',
      },
    ],
  },
  {
    text: 'Siddharth had to explain cloud data safety to business managers who had no technical background. When he practiced his slides with his sister, she felt lost because of hard computer words. Siddharth changed his talk to compare cloud safety to an office building with ID badges, locked doors, and visitor logs. The next day, the managers understood every point clearly and approved his project right away.',
    mcqs: [
      {
        question: 'Who helped Siddharth see that his first slides were too hard?',
        options: [
          'His manager',
          'His sister',
          'His professor',
          'A client',
        ],
        correctIndex: 1,
        explanation: 'His sister felt lost when he practiced with her.',
      },
      {
        question: 'What did Siddharth compare cloud safety to?',
        options: [
          'A locked bicycle',
          'An office building with ID badges and visitor logs',
          'A train station',
          'A library card',
        ],
        correctIndex: 1,
        explanation:
          'He compared it to an office building with ID badges, locked doors, and visitor logs.',
      },
      {
        question: 'What did the business managers do after his talk?',
        options: [
          'Asked for another week',
          'Approved his project right away',
          'Canceled the project',
          'Requested more slides',
        ],
        correctIndex: 1,
        explanation: 'They approved his project right away.',
      },
    ],
  },
  {
    text: 'Maya loved baking and sold homemade oat bars to morning joggers at the park. At first she used plastic wrappers, but regular buyers asked for a greener choice. Maya switched to paper pouches and offered a small discount to joggers who brought their own clean steel boxes. Soon a nearby yoga studio heard about her eco-friendly snacks and ordered fifty bars every week.',
    mcqs: [
      {
        question: 'Who bought Maya’s homemade oat bars at the park?',
        options: [
          'Schoolchildren',
          'Morning joggers',
          'Office workers',
          'Tourists',
        ],
        correctIndex: 1,
        explanation: 'She sold them to morning joggers at the park.',
      },
      {
        question: 'Who got a small discount from Maya?',
        options: [
          'First-time buyers',
          'Joggers who brought their own clean steel boxes',
          'People who bought ten bars',
          'Friends from college',
        ],
        correctIndex: 1,
        explanation:
          'She offered a small discount to joggers who brought their own clean steel boxes.',
      },
      {
        question: 'What business ordered fifty bars every week?',
        options: [
          'A bakery',
          'A nearby yoga studio',
          'A grocery store',
          'A sports club',
        ],
        correctIndex: 1,
        explanation: 'A nearby yoga studio ordered fifty bars every week.',
      },
    ],
  },
  {
    text: 'Varun was on his college debate team preparing for a big contest. During practice, his team often lost points in the final minute because they rushed through too many new ideas at the end. Varun suggested a calm ending rule: repeat only their two best points and answer the other team’s main question. After two weeks of practice, judges praised their clear ending and the team reached the semifinals.',
    mcqs: [
      {
        question: 'Why did Varun’s debate team lose points in the final minute?',
        options: [
          'They spoke too quietly',
          'They rushed through too many new ideas at the end',
          'They ran out of water',
          'They arrived late',
        ],
        correctIndex: 1,
        explanation: 'They rushed through too many new ideas at the end.',
      },
      {
        question: 'How many best points did Varun’s ending rule repeat?',
        options: ['One', 'Two', 'Four', 'Six'],
        correctIndex: 1,
        explanation: 'They repeated only their two best points.',
      },
      {
        question: 'How far did the team reach in the contest?',
        options: [
          'First round',
          'Quarterfinals',
          'Semifinals',
          'Finals',
        ],
        correctIndex: 2,
        explanation: 'The team reached the semifinals.',
      },
    ],
  },
  {
    text: 'Nandini joined a college buddy program helping new first-year students settle in. Her buddy, Kiran, missed his family and fell behind on lab work during his first month. Instead of scolding him, Nandini met him for tea once a week and shared how she felt nervous in her first year too. She helped him make a simple study timetable and introduced him to a study group, helping his grades rise.',
    mcqs: [
      {
        question: 'Who did Nandini help in the college buddy program?',
        options: ['A teacher', 'Kiran, a first-year student', 'Her cousin', 'A librarian'],
        correctIndex: 1,
        explanation: 'She helped Kiran, a first-year student.',
      },
      {
        question: 'How often did Nandini meet Kiran for tea?',
        options: ['Every day', 'Once a week', 'Once a month', 'Twice a year'],
        correctIndex: 1,
        explanation: 'She met him for tea once a week.',
      },
      {
        question: 'What did Nandini help Kiran make?',
        options: [
          'A science project',
          'A simple study timetable',
          'A resume',
          'A website',
        ],
        correctIndex: 1,
        explanation: 'She helped him make a simple study timetable.',
      },
    ],
  },
  {
    text: 'Gaurav worked on a software support desk helping business clients fix bugs. Before, engineers closed solved issues with just one word: "Fixed." Clients often wrote back confused about whether they needed to restart their computers. Gaurav created a short three-line reply: what caused the problem, what was fixed, and what the client should do next. Follow-up questions dropped by seventy percent, and clients felt much happier.',
    mcqs: [
      {
        question: 'What one word did engineers write before Gaurav’s change?',
        options: ['"Done"', '"Fixed"', '"Closed"', '"Okay"'],
        correctIndex: 1,
        explanation: 'Engineers closed solved issues with just one word: "Fixed."',
      },
      {
        question: 'How many lines were in Gaurav’s new reply format?',
        options: ['One line', 'Two lines', 'Three lines', 'Six lines'],
        correctIndex: 2,
        explanation: 'Gaurav created a short three-line reply.',
      },
      {
        question: 'By how much did follow-up questions drop?',
        options: [
          'Twenty percent',
          'Fifty percent',
          'Seventy percent',
          'Ninety percent',
        ],
        correctIndex: 2,
        explanation: 'Follow-up questions dropped by seventy percent.',
      },
    ],
  },
];

export const SEED_STORIES: SeedStory[] = [
  ...BASE_STORIES,
  ...EXTRA_STORIES_PART2,
  ...EXTRA_STORIES_PART3,
  ...EXTRA_STORIES_PART4,
];
