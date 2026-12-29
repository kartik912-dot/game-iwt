// Cricket Auction Game data — real franchises & players. Money units: IPL/WPL in lakh rupees, BBL/WBBL in AUD.
(function (root) {
  const P = (n, r, c, b, s) => ({ n, r, c, b, s });
  const LEAGUES = {
    ipl: {
      id: "ipl", name: "IPL", full: "Indian Premier League", home: "India", currency: "inr",
      purse: 12000, miniPurse: 3500, squadMin: 18, squadMax: 25, miniSquadMax: 25, overseasMax: 8, minBase: 30,
      note: "Mega auction: ₹120 cr purse, build from scratch. Mini auction: 8 retained per team + ₹35 cr for released players.",
      teams: [
        ["CSK", "Chennai Super Kings", "#f9cd05"], ["MI", "Mumbai Indians", "#004ba0"], ["RCB", "Royal Challengers Bengaluru", "#ec1c24"],
        ["KKR", "Kolkata Knight Riders", "#3a225d"], ["SRH", "Sunrisers Hyderabad", "#f26522"], ["RR", "Rajasthan Royals", "#ea1a85"],
        ["DC", "Delhi Capitals", "#17449b"], ["PBKS", "Punjab Kings", "#d71920"], ["LSG", "Lucknow Super Giants", "#0057a8"], ["GT", "Gujarat Titans", "#1c2b4a"]
      ].map(([id, name, color]) => ({ id, name, color })),
      retained: {
        CSK: ["Ruturaj Gaikwad", "MS Dhoni", "Ravindra Jadeja", "Shivam Dube", "Matheesha Pathirana", "Noor Ahmad", "Rachin Ravindra", "Khaleel Ahmed"],
        MI: ["Rohit Sharma", "Hardik Pandya", "Jasprit Bumrah", "Suryakumar Yadav", "Tilak Varma", "Trent Boult", "Deepak Chahar", "Mitchell Santner"],
        RCB: ["Virat Kohli", "Phil Salt", "Rajat Patidar", "Josh Hazlewood", "Krunal Pandya", "Tim David", "Bhuvneshwar Kumar", "Jitesh Sharma"],
        KKR: ["Sunil Narine", "Andre Russell", "Varun Chakravarthy", "Rinku Singh", "Harshit Rana", "Quinton de Kock", "Ajinkya Rahane", "Ramandeep Singh"],
        SRH: ["Pat Cummins", "Travis Head", "Abhishek Sharma", "Heinrich Klaasen", "Nitish Kumar Reddy", "Ishan Kishan", "Mohammed Shami", "Harshal Patel"],
        RR: ["Sanju Samson", "Yashasvi Jaiswal", "Riyan Parag", "Dhruv Jurel", "Shimron Hetmyer", "Jofra Archer", "Sandeep Sharma", "Wanindu Hasaranga"],
        DC: ["KL Rahul", "Axar Patel", "Kuldeep Yadav", "Mitchell Starc", "Tristan Stubbs", "Abishek Porel", "Ashutosh Sharma", "T Natarajan"],
        PBKS: ["Shreyas Iyer", "Arshdeep Singh", "Yuzvendra Chahal", "Marcus Stoinis", "Glenn Maxwell", "Shashank Singh", "Prabhsimran Singh", "Marco Jansen"],
        LSG: ["Rishabh Pant", "Nicholas Pooran", "David Miller", "Aiden Markram", "Ravi Bishnoi", "Mayank Yadav", "Avesh Khan", "Mitchell Marsh"],
        GT: ["Shubman Gill", "Rashid Khan", "Jos Buttler", "Sai Sudharsan", "Mohammed Siraj", "Prasidh Krishna", "Shahrukh Khan", "Washington Sundar"]
      },
      players: [
        P("Virat Kohli","BAT","India",200,96),P("Rohit Sharma","BAT","India",200,94),P("MS Dhoni","WK","India",200,92),P("Jasprit Bumrah","BOWL","India",200,97),
        P("Rishabh Pant","WK","India",200,93),P("Shubman Gill","BAT","India",200,94),P("Hardik Pandya","AR","India",200,92),P("Rashid Khan","BOWL","Afghanistan",200,95),
        P("Suryakumar Yadav","BAT","India",200,94),P("KL Rahul","WK","India",200,92),P("Shreyas Iyer","BAT","India",200,91),P("Sanju Samson","WK","India",200,90),
        P("Yashasvi Jaiswal","BAT","India",200,92),P("Abhishek Sharma","BAT","India",150,91),P("Travis Head","BAT","Australia",200,93),P("Pat Cummins","BOWL","Australia",200,92),
        P("Jos Buttler","WK","England",200,93),P("Heinrich Klaasen","WK","South Africa",200,93),P("Nicholas Pooran","WK","West Indies",200,92),P("Sunil Narine","AR","West Indies",200,93),
        P("Andre Russell","AR","West Indies",200,92),P("Ravindra Jadeja","AR","India",200,92),P("Axar Patel","AR","India",150,90),P("Kuldeep Yadav","BOWL","India",150,91),
        P("Arshdeep Singh","BOWL","India",150,90),P("Varun Chakravarthy","BOWL","India",150,90),P("Phil Salt","WK","England",200,90),P("Mitchell Starc","BOWL","Australia",200,91),
        P("Trent Boult","BOWL","New Zealand",200,90),P("Josh Hazlewood","BOWL","Australia",200,90),P("Cameron Green","AR","Australia",200,92),P("Harry Brook","BAT","England",200,91),
        P("Ben Stokes","AR","England",200,90),P("Kane Williamson","BAT","New Zealand",200,90),P("David Warner","BAT","Australia",200,89),P("Steve Smith","BAT","Australia",150,88),
        P("Glenn Maxwell","AR","Australia",200,89),P("Marcus Stoinis","AR","Australia",200,88),P("Mitchell Marsh","AR","Australia",200,89),P("David Miller","BAT","South Africa",200,89),
        P("Aiden Markram","BAT","South Africa",200,88),P("Quinton de Kock","WK","South Africa",200,88),P("Ruturaj Gaikwad","BAT","India",150,90),P("Rajat Patidar","BAT","India",150,88),
        P("Tilak Varma","BAT","India",150,89),P("Rinku Singh","BAT","India",150,88),P("Nitish Kumar Reddy","AR","India",150,87),P("Riyan Parag","AR","India",150,87),
        P("Dhruv Jurel","WK","India",100,85),P("Ishan Kishan","WK","India",200,88),P("Jitesh Sharma","WK","India",100,85),P("Shivam Dube","AR","India",100,86),
        P("Washington Sundar","AR","India",100,86),P("Krunal Pandya","AR","India",100,85),P("Deepak Chahar","BOWL","India",100,85),P("Bhuvneshwar Kumar","BOWL","India",100,86),
        P("Mohammed Shami","BOWL","India",200,89),P("Mohammed Siraj","BOWL","India",150,88),P("Yuzvendra Chahal","BOWL","India",150,88),P("Ravi Bishnoi","BOWL","India",100,86),
        P("Harshal Patel","BOWL","India",100,85),P("Avesh Khan","BOWL","India",100,84),P("Prasidh Krishna","BOWL","India",100,85),P("Khaleel Ahmed","BOWL","India",100,83),
        P("T Natarajan","BOWL","India",100,84),P("Sandeep Sharma","BOWL","India",75,83),P("Harshit Rana","BOWL","India",75,84),P("Mayank Yadav","BOWL","India",75,85),
        P("Sai Sudharsan","BAT","India",100,88),P("Shashank Singh","BAT","India",75,84),P("Prabhsimran Singh","WK","India",75,83),P("Abishek Porel","WK","India",50,82),
        P("Ashutosh Sharma","BAT","India",50,82),P("Shahrukh Khan","BAT","India",75,82),P("Ramandeep Singh","AR","India",50,81),P("Ajinkya Rahane","BAT","India",150,84),
        P("Matheesha Pathirana","BOWL","Sri Lanka",150,88),P("Noor Ahmad","BOWL","Afghanistan",100,86),P("Rachin Ravindra","AR","New Zealand",150,88),P("Tim David","BAT","Australia",100,86),
        P("Jofra Archer","BOWL","England",200,89),P("Shimron Hetmyer","BAT","West Indies",150,86),P("Wanindu Hasaranga","AR","Sri Lanka",150,87),P("Tristan Stubbs","WK","South Africa",100,86),
        P("Marco Jansen","AR","South Africa",150,87),P("Mitchell Santner","AR","New Zealand",100,85),P("Liam Livingstone","AR","England",200,88),P("Sam Curran","AR","England",200,87),
        P("Faf du Plessis","BAT","South Africa",200,88),P("Kagiso Rabada","BOWL","South Africa",200,90),P("Anrich Nortje","BOWL","South Africa",150,86),P("Lungi Ngidi","BOWL","South Africa",100,84),
        P("Adam Zampa","BOWL","Australia",100,85),P("Josh Inglis","WK","Australia",100,85),P("Jake Fraser-McGurk","BAT","Australia",100,84),P("Tim Southee","BOWL","New Zealand",100,83),
        P("Lockie Ferguson","BOWL","New Zealand",150,85),P("Glenn Phillips","AR","New Zealand",100,86),P("Daryl Mitchell","AR","New Zealand",100,85),P("Mustafizur Rahman","BOWL","Bangladesh",100,84),
        P("Maheesh Theekshana","BOWL","Sri Lanka",100,84),P("Pathum Nissanka","BAT","Sri Lanka",75,82),P("Kusal Mendis","WK","Sri Lanka",75,82),P("Azmatullah Omarzai","AR","Afghanistan",100,84),
        P("Rahmanullah Gurbaz","WK","Afghanistan",100,84),P("Allah Ghazanfar","BOWL","Afghanistan",50,80),P("Spencer Johnson","BOWL","Australia",75,82),P("Nathan Ellis","BOWL","Australia",75,82),
        P("Ben Dwarshuis","BOWL","Australia",50,80),P("Aaron Hardie","AR","Australia",50,80),P("Cooper Connolly","AR","Australia",50,80),P("Sherfane Rutherford","BAT","West Indies",75,82),
        P("Romario Shepherd","AR","West Indies",75,82),P("Alzarri Joseph","BOWL","West Indies",100,83),P("Rovman Powell","BAT","West Indies",100,83),P("Shai Hope","WK","West Indies",75,83),
        P("Devdutt Padikkal","BAT","India",75,82),P("Karun Nair","BAT","India",50,80),P("Manish Pandey","BAT","India",75,80),P("Mayank Agarwal","BAT","India",100,81),
        P("Prithvi Shaw","BAT","India",75,81),P("Sarfaraz Khan","BAT","India",50,80),P("Rahul Tripathi","BAT","India",75,81),P("Nitish Rana","BAT","India",100,82),
        P("Venkatesh Iyer","AR","India",200,85),P("Deepak Hooda","AR","India",75,80),P("Vijay Shankar","AR","India",50,79),P("Shahbaz Ahmed","AR","India",50,79),
        P("Rahul Chahar","BOWL","India",50,80),P("Shardul Thakur","AR","India",75,81),P("Umran Malik","BOWL","India",50,80),P("Navdeep Saini","BOWL","India",50,79),
        P("Ishant Sharma","BOWL","India",75,80),P("Umesh Yadav","BOWL","India",75,80),P("Jaydev Unadkat","BOWL","India",50,79),P("Mohit Sharma","BOWL","India",50,80),
        P("Vaibhav Arora","BOWL","India",50,81),P("Mukesh Kumar","BOWL","India",50,81),P("Akash Deep","BOWL","India",50,80),P("Yash Dayal","BOWL","India",50,80),
        P("Rasikh Salam","BOWL","India",30,78),P("Anshul Kamboj","BOWL","India",30,79),P("Digvesh Rathi","BOWL","India",30,80),P("Vipraj Nigam","AR","India",30,79),
        P("Priyansh Arya","BAT","India",30,81),P("Vaibhav Suryavanshi","BAT","India",30,82),P("Ayush Mhatre","BAT","India",30,80),P("Suryansh Shedge","AR","India",30,78),
        P("Nehal Wadhera","BAT","India",50,80),P("Anuj Rawat","WK","India",30,77),P("Kumar Kushagra","WK","India",30,77),P("Sameer Rizvi","BAT","India",30,78),
        P("Angkrish Raghuvanshi","BAT","India",30,79),P("Manav Suthar","AR","India",30,77),P("Harpreet Brar","AR","India",30,78),P("Swapnil Singh","AR","India",30,77)
      ]
    },
    wpl: {
      id: "wpl", name: "WPL", full: "Women's Premier League", home: "India", currency: "inr",
      purse: 1500, squadMin: 15, squadMax: 18, overseasMax: 6, minBase: 10,
      note: "₹15 cr purse, squads of 15–18, max 6 overseas.",
      teams: [["MIW","Mumbai Indians Women","#004ba0"],["RCBW","Royal Challengers Bengaluru Women","#ec1c24"],["DCW","Delhi Capitals Women","#17449b"],["UPW","UP Warriorz","#f7c948"],["GG","Gujarat Giants","#e87722"]].map(([id,name,color])=>({id,name,color})),
      players: [
        P("Smriti Mandhana","BAT","India",100,95),P("Harmanpreet Kaur","BAT","India",100,94),P("Jemimah Rodrigues","BAT","India",50,91),P("Shafali Verma","BAT","India",50,91),
        P("Richa Ghosh","WK","India",50,90),P("Deepti Sharma","AR","India",50,91),P("Renuka Singh","BOWL","India",50,88),P("Shreyanka Patil","BOWL","India",30,86),
        P("Asha Sobhana","BOWL","India",30,85),P("Yastika Bhatia","WK","India",30,85),P("Harleen Deol","BAT","India",30,84),P("Sneh Rana","AR","India",30,84),
        P("Radha Yadav","AR","India",30,83),P("Rajeshwari Gayakwad","BOWL","India",30,83),P("Poonam Yadav","BOWL","India",30,82),P("Arundhati Reddy","BOWL","India",30,82),
        P("Meghna Singh","BOWL","India",30,81),P("Titas Sadhu","BOWL","India",10,80),P("Shweta Sehrawat","BAT","India",10,80),P("Uma Chetry","WK","India",10,78),
        P("Ellyse Perry","AR","Australia",100,96),P("Meg Lanning","BAT","Australia",100,94),P("Ashleigh Gardner","AR","Australia",100,93),P("Annabel Sutherland","AR","Australia",50,91),
        P("Phoebe Litchfield","BAT","Australia",50,90),P("Beth Mooney","WK","Australia",100,92),P("Alana King","BOWL","Australia",50,88),P("Georgia Wareham","AR","Australia",50,87),
        P("Tahlia McGrath","AR","Australia",50,88),P("Darcie Brown","BOWL","Australia",50,87),P("Sophie Molineux","AR","Australia",30,85),P("Grace Harris","AR","Australia",30,85),
        P("Nat Sciver-Brunt","AR","England",100,95),P("Sophie Ecclestone","BOWL","England",50,92),P("Alice Capsey","AR","England",50,87),P("Danni Wyatt-Hodge","BAT","England",50,87),
        P("Kate Cross","BOWL","England",30,84),P("Issy Wong","BOWL","England",30,83),P("Amelia Kerr","AR","New Zealand",100,92),P("Sophie Devine","AR","New Zealand",50,90),
        P("Lea Tahuhu","BOWL","New Zealand",30,83),P("Hayley Matthews","AR","West Indies",50,91),P("Deandra Dottin","AR","West Indies",50,88),P("Chinelle Henry","AR","West Indies",30,83),
        P("Marizanne Kapp","AR","South Africa",50,91),P("Shabnim Ismail","BOWL","South Africa",50,88),P("Laura Wolvaardt","BAT","South Africa",50,90),P("Chamari Athapaththu","AR","Sri Lanka",50,88),
        P("Harshitha Samarawickrama","BAT","Sri Lanka",30,82),P("Nida Dar","AR","Pakistan",30,83),P("Fatima Sana","AR","Pakistan",30,82),P("Georgia Voll","BAT","Australia",30,83),
        P("Charli Knott","AR","Australia",30,82),P("Milly Illingworth","BOWL","Australia",10,79),P("Sajana Sajeevan","AR","India",10,78),P("Minnu Mani","AR","India",10,78),
        P("Saika Ishaque","BOWL","India",10,80),P("Mannat Kashyap","BOWL","India",10,77),P("Kashvee Gautam","AR","India",10,79),P("Priya Mishra","BOWL","India",10,78),
        P("Tanuj Kanwar","BOWL","India",10,77),P("Simran Shaikh","BAT","India",10,77),P("Dayalan Hemalatha","AR","India",30,81),P("Anushka Sharma","BAT","India",10,76)
      ]
    },
    bbl: {
      id: "bbl", name: "BBL", full: "Big Bash League (auction adaptation of the real salary cap)", home: "Australia", currency: "aud",
      purse: 3180000, squadMin: 15, squadMax: 18, overseasMax: 3, minBase: 42000,
      note: "Auction adaptation: A$3.18m cap, squads 15–18, max 5 overseas.",
      teams: [["SIX","Sydney Sixers","#e6007e"],["THU","Sydney Thunder","#8dc63f"],["STA","Melbourne Stars","#00a651"],["REN","Melbourne Renegades","#ed1c24"],["HEA","Brisbane Heat","#00aeef"],["SCO","Perth Scorchers","#f58220"],["STR","Adelaide Strikers","#0099d8"],["HUR","Hobart Hurricanes","#6c2bd9"]].map(([id,name,color])=>({id,name,color})),
      players: [
        P("Travis Head","BAT","Australia",250000,94),P("Steve Smith","BAT","Australia",250000,92),P("Glenn Maxwell","AR","Australia",250000,92),P("Marcus Stoinis","AR","Australia",200000,90),
        P("Mitchell Marsh","AR","Australia",200000,90),P("David Warner","BAT","Australia",200000,90),P("Josh Inglis","WK","Australia",150000,89),P("Alex Carey","WK","Australia",150000,88),
        P("Marnus Labuschagne","BAT","Australia",150000,88),P("Usman Khawaja","BAT","Australia",150000,87),P("Matthew Wade","WK","Australia",100000,85),P("Aaron Finch","BAT","Australia",100000,84),
        P("Chris Lynn","BAT","Australia",150000,87),P("Ben McDermott","WK","Australia",100000,85),P("D'Arcy Short","AR","Australia",100000,84),P("Ashton Turner","BAT","Australia",100000,85),
        P("Josh Philippe","WK","Australia",100000,85),P("Moises Henriques","AR","Australia",100000,85),P("Daniel Sams","AR","Australia",100000,85),P("Sean Abbott","BOWL","Australia",100000,85),
        P("Adam Zampa","BOWL","Australia",150000,88),P("Nathan Lyon","BOWL","Australia",100000,85),P("Ashton Agar","AR","Australia",100000,85),P("Jhye Richardson","BOWL","Australia",100000,85),
        P("Jason Behrendorff","BOWL","Australia",100000,84),P("Andrew Tye","BOWL","Australia",75000,83),P("Kane Richardson","BOWL","Australia",75000,82),P("Peter Siddle","BOWL","Australia",75000,82),
        P("Ben Dwarshuis","BOWL","Australia",75000,83),P("Spencer Johnson","BOWL","Australia",100000,85),P("Xavier Bartlett","BOWL","Australia",75000,84),P("Nathan McAndrew","AR","Australia",75000,82),
        P("Jake Fraser-McGurk","BAT","Australia",100000,85),P("Cooper Connolly","AR","Australia",75000,83),P("Aaron Hardie","AR","Australia",75000,83),P("Matt Short","AR","Australia",100000,86),
        P("Tim David","BAT","Australia",150000,87),P("Nathan Ellis","BOWL","Australia",100000,84),P("Riley Meredith","BOWL","Australia",75000,83),P("Billy Stanlake","BOWL","Australia",75000,81),
        P("Mitch Owen","AR","Australia",75000,83),P("Sam Konstas","BAT","Australia",75000,82),P("Oliver Davies","BAT","Australia",75000,82),P("Will Salzmann","AR","Australia",42000,78),
        P("Sam Harper","WK","Australia",75000,82),P("Jimmy Peirson","WK","Australia",75000,81),P("Max Bryant","BAT","Australia",75000,82),P("Michael Neser","AR","Australia",100000,84),
        P("Mark Steketee","BOWL","Australia",75000,82),P("Matthew Kuhnemann","BOWL","Australia",75000,82),P("Tom Rogers","BOWL","Australia",42000,79),P("Lloyd Pope","BOWL","Australia",42000,79),
        P("Cameron Boyce","BOWL","Australia",75000,81),P("Chris Green","AR","Australia",75000,81),P("Jack Edwards","AR","Australia",75000,82),P("Hayden Kerr","AR","Australia",75000,81),
        P("Babar Azam","BAT","Pakistan",250000,92),P("Shaheen Afridi","BOWL","Pakistan",200000,90),P("Mohammad Rizwan","WK","Pakistan",200000,89),P("Shadab Khan","AR","Pakistan",150000,87),
        P("Haris Rauf","BOWL","Pakistan",150000,87),P("Rashid Khan","BOWL","Afghanistan",250000,94),P("Noor Ahmad","BOWL","Afghanistan",100000,85),P("Sam Curran","AR","England",200000,88),
        P("Tom Curran","AR","England",100000,84),P("Alex Hales","BAT","England",150000,86),P("James Vince","BAT","England",150000,86),P("Laurie Evans","BAT","England",100000,83),
        P("Colin Munro","BAT","New Zealand",150000,86),P("Tim Seifert","WK","New Zealand",100000,84),P("Lockie Ferguson","BOWL","New Zealand",150000,86),P("Trent Boult","BOWL","New Zealand",200000,89),
        P("Shai Hope","WK","West Indies",100000,84),P("Sherfane Rutherford","BAT","West Indies",100000,83),P("Akeal Hosein","BOWL","West Indies",100000,84)
      ]
    },
    wbbl: {
      id: "wbbl", name: "WBBL", full: "Women's Big Bash League (auction adaptation of the real salary cap)", home: "Australia", currency: "aud",
      purse: 772000, squadMin: 15, squadMax: 15, overseasMax: 5, minBase: 22000,
      note: "Auction adaptation: A$772k cap, squads of 15, max 5 overseas.",
      teams: [["SIXW","Sydney Sixers Women","#e6007e"],["THUW","Sydney Thunder Women","#8dc63f"],["STAW","Melbourne Stars Women","#00a651"],["RENW","Melbourne Renegades Women","#ed1c24"],["HEAW","Brisbane Heat Women","#00aeef"],["SCOW","Perth Scorchers Women","#f58220"],["STRW","Adelaide Strikers Women","#0099d8"],["HURW","Hobart Hurricanes Women","#6c2bd9"]].map(([id,name,color])=>({id,name,color})),
      players: [
        P("Ellyse Perry","AR","Australia",110000,96),P("Meg Lanning","BAT","Australia",100000,94),P("Ashleigh Gardner","AR","Australia",100000,93),P("Beth Mooney","WK","Australia",100000,93),
        P("Annabel Sutherland","AR","Australia",80000,91),P("Phoebe Litchfield","BAT","Australia",70000,90),P("Alana King","BOWL","Australia",60000,88),P("Georgia Wareham","AR","Australia",60000,87),
        P("Tahlia McGrath","AR","Australia",60000,88),P("Darcie Brown","BOWL","Australia",60000,87),P("Sophie Molineux","AR","Australia",50000,86),P("Grace Harris","AR","Australia",50000,86),
        P("Georgia Voll","BAT","Australia",50000,85),P("Charli Knott","AR","Australia",40000,83),P("Milly Illingworth","BOWL","Australia",30000,80),P("Heather Graham","AR","Australia",50000,84),
        P("Nicola Carey","AR","Australia",50000,84),P("Molly Strano","BOWL","Australia",40000,83),P("Belinda Vakarewa","BOWL","Australia",30000,80),P("Stella Campbell","BOWL","Australia",30000,80),
        P("Tess Flintoff","AR","Australia",40000,82),P("Ella Hayward","AR","Australia",40000,82),P("Amy Hunter","WK","Ireland",30000,80),P("Saskia Horley","AR","Australia",22000,77),
        P("Claire Moore","BAT","Australia",30000,79),P("Anika Learoyd","BAT","Australia",30000,79),P("Rachel Trenaman","AR","Australia",30000,79),P("Samara Dulvin","BOWL","Australia",22000,76),
        P("Lizelle Lee","WK","South Africa",60000,87),P("Mignon du Preez","BAT","South Africa",40000,83),P("Hayley Silver-Holmes","BOWL","Australia",30000,79),P("Courtney Sippel","BOWL","Australia",30000,80),
        P("Lucy Hamilton","BOWL","Australia",30000,80),P("Sianna Ginger","AR","Australia",22000,77),P("Bonnie Berry","AR","Australia",22000,77),P("Ruby Strange","BOWL","Australia",22000,76),
        P("Chloe Piparo","BAT","Australia",40000,81),P("Piepa Cleary","BOWL","Australia",40000,81),P("Lilly Mills","BOWL","Australia",30000,79),P("Shay Manolini","BOWL","Australia",22000,76),
        P("Maddy Darke","WK","Australia",30000,79),P("Ines McKeon","BAT","France",22000,77),P("Katie Mack","BAT","Australia",40000,81),P("Bridget Patterson","WK","Australia",40000,81),
        P("Anesu Mushangwe","BOWL","Zimbabwe",30000,79),P("Smriti Mandhana","BAT","India",100000,94),P("Jemimah Rodrigues","BAT","India",70000,90),P("Shafali Verma","BAT","India",70000,90),
        P("Harmanpreet Kaur","BAT","India",80000,92),P("Deepti Sharma","AR","India",60000,89),P("Richa Ghosh","WK","India",60000,88),P("Nat Sciver-Brunt","AR","England",100000,94),
        P("Sophie Ecclestone","BOWL","England",70000,91),P("Danni Wyatt-Hodge","BAT","England",60000,87),P("Alice Capsey","AR","England",50000,85),P("Amelia Kerr","AR","New Zealand",80000,91),
        P("Sophie Devine","AR","New Zealand",70000,89),P("Hayley Matthews","AR","West Indies",70000,90),P("Deandra Dottin","AR","West Indies",60000,87),P("Marizanne Kapp","AR","South Africa",70000,90),
        P("Chamari Athapaththu","AR","Sri Lanka",50000,86)
      ]
    }
  };

  // Extra domestic depth so full squads can actually be filled
  LEAGUES.wpl.players.push(
    P("Priya Punia","BAT","India",30,80),P("Sabbhineni Meghana","BAT","India",30,80),P("Kiran Navgire","BAT","India",30,80),P("Disha Kasat","BAT","India",10,77),
    P("Chloe Tryon","AR","South Africa",30,82),P("Sune Luus","AR","South Africa",30,81),P("Molly Strano","BOWL","Australia",30,80),P("Nicola Carey","AR","Australia",30,81),
    P("Heather Graham","AR","Australia",30,81),P("Amanda-Jade Wellington","BOWL","Australia",30,80),P("Kim Garth","AR","Australia",30,81),P("Freya Kemp","AR","England",30,80),
    P("Lauren Bell","BOWL","England",30,81),P("Sarah Glenn","BOWL","England",30,81),P("Maia Bouchier","BAT","England",30,80),P("Eden Carson","BOWL","New Zealand",10,78),
    P("Fran Jonas","BOWL","New Zealand",10,77),P("Shikha Pandey","AR","India",30,81),P("Ekta Bisht","BOWL","India",10,78),P("Anjali Sarvani","BOWL","India",10,77)
  );
  LEAGUES.bbl.players.push(
    P("Hilton Cartwright","AR","Australia",75000,81),P("Beau Webster","AR","Australia",100000,83),P("Sam Whiteman","WK","Australia",75000,81),P("Nick Larkin","BAT","Australia",42000,78),
    P("Kurtis Patterson","BAT","Australia",75000,81),P("Daniel Hughes","BAT","Australia",75000,81),P("Jordan Silk","BAT","Australia",75000,81),P("Ben Manenti","AR","Australia",42000,78),
    P("Joel Davies","AR","Australia",42000,78),P("Tanveer Sangha","BOWL","Australia",75000,81),P("Adam Milne","BOWL","New Zealand",100000,83),P("Finn Allen","BAT","New Zealand",150000,86),
    P("Glenn Phillips","AR","New Zealand",150000,86),P("Rachin Ravindra","AR","New Zealand",150000,87),P("Daryl Mitchell","AR","New Zealand",100000,84),P("Joe Root","BAT","England",200000,90),
    P("Harry Brook","BAT","England",200000,89),P("Jos Buttler","WK","England",250000,91),P("Phil Salt","WK","England",150000,87),P("Will Jacks","AR","England",150000,86),
    P("Liam Livingstone","AR","England",150000,87),P("Reece Topley","BOWL","England",100000,83),P("Chris Jordan","BOWL","England",100000,83),P("Andre Russell","AR","West Indies",200000,89),
    P("Sunil Narine","AR","West Indies",200000,90),P("Nicholas Pooran","WK","West Indies",200000,89),P("Kieron Pollard","AR","West Indies",150000,86),P("Quinton de Kock","WK","South Africa",200000,89),
    P("David Miller","BAT","South Africa",150000,86),P("Kagiso Rabada","BOWL","South Africa",200000,90),P("Tabraiz Shamsi","BOWL","South Africa",100000,84),P("Wanindu Hasaranga","AR","Sri Lanka",150000,86),
    P("Maheesh Theekshana","BOWL","Sri Lanka",100000,83),P("Pathum Nissanka","BAT","Sri Lanka",100000,83),P("Sikandar Raza","AR","Zimbabwe",100000,84),P("Paul Stirling","BAT","Ireland",100000,83),
    P("George Munsey","BAT","Scotland",75000,81),P("Mark Adair","BOWL","Ireland",75000,81),P("Cameron Bancroft","WK","Australia",75000,81),P("Baxter Holt","WK","Australia",42000,77)
  );
  LEAGUES.wbbl.players.push(
    P("Amanda-Jade Wellington","BOWL","Australia",40000,82),P("Kim Garth","AR","Australia",50000,84),P("Tayla Vlaeminck","BOWL","Australia",40000,81),P("Georgia Prestwidge","BOWL","Australia",30000,79),
    P("Charis Bekker","AR","Australia",22000,76),P("Ella Wilson","BOWL","Australia",22000,76),P("Hasrat Gill","AR","Australia",22000,77),P("Sara Kennedy","BOWL","Australia",22000,76),
    P("Milly Clark","AR","Australia",22000,76),P("Amy Smith","BOWL","Australia",30000,79),P("Callie Wilson","WK","Australia",22000,76),P("Mia Barwick","BOWL","Australia",22000,75),
    P("Sammy-Jo Johnson","AR","Australia",40000,81),P("Jannatul Ferdus","BOWL","Bangladesh",22000,75),P("Shorna Akter","AR","Bangladesh",30000,78),P("Rabeya Khan","AR","Bangladesh",30000,78),
    P("Laura Wolvaardt","BAT","South Africa",60000,87),P("Shabnim Ismail","BOWL","South Africa",50000,85),P("Chloe Tryon","AR","South Africa",40000,82),P("Sune Luus","AR","South Africa",40000,81),
    P("Freya Kemp","AR","England",40000,81),P("Lauren Bell","BOWL","England",40000,81),P("Sarah Glenn","BOWL","England",40000,81),P("Maia Bouchier","BAT","England",40000,80),
    P("Eden Carson","BOWL","New Zealand",30000,79),P("Lea Tahuhu","BOWL","New Zealand",40000,81),P("Georgia Plimmer","BAT","New Zealand",30000,79),P("Izzy Gaze","WK","New Zealand",30000,78),
    P("Yastika Bhatia","WK","India",40000,82),P("Shreyanka Patil","BOWL","India",40000,82),P("Renuka Singh","BOWL","India",40000,83),P("Radha Yadav","AR","India",30000,80),
    P("Sneh Rana","AR","India",30000,80),P("Harleen Deol","BAT","India",30000,80),P("Priya Punia","BAT","India",30000,79),P("Kiran Navgire","BAT","India",30000,79),
    P("Chinelle Henry","AR","West Indies",40000,81),P("Zaida James","AR","West Indies",22000,76),P("Aaliyah Alleyne","AR","West Indies",30000,78),P("Orla Prendergast","AR","Ireland",40000,81),
    P("Gaby Lewis","BAT","Ireland",30000,79),P("Arlene Kelly","BOWL","Ireland",30000,78),P("Kathryn Bryce","AR","Scotland",30000,79),P("Sarah Bryce","WK","Scotland",30000,78)
  );


  LEAGUES.ipl.players.push(
    P("Abdul Samad","BAT","India",50,79),P("Mohsin Khan","BOWL","India",50,80),
    P("Yash Thakur","BOWL","India",50,79),P("Simarjeet Singh","BOWL","India",30,78),P("Vyshak Vijaykumar","BOWL","India",30,78),P("Darshan Nalkande","BOWL","India",30,77),
    P("Kartik Tyagi","BOWL","India",50,79),P("Chetan Sakariya","BOWL","India",50,78),P("Akash Madhwal","BOWL","India",30,79),P("Suyash Sharma","BOWL","India",30,78),
    P("Karn Sharma","BOWL","India",50,78),P("Piyush Chawla","BOWL","India",50,79),P("Amit Mishra","BOWL","India",50,78),P("Mayank Markande","BOWL","India",50,79),
    P("R Sai Kishore","BOWL","India",50,79),P("K Gowtham","AR","India",50,78),P("Lalit Yadav","AR","India",30,77),P("Ripal Patel","AR","India",30,76),
    P("Aman Khan","AR","India",30,77),P("Shubham Dubey","BAT","India",30,77),P("Atharva Taide","BAT","India",30,77),
    P("Yash Dhull","BAT","India",30,77),P("Shaik Rasheed","BAT","India",30,77),P("Ricky Bhui","BAT","India",30,76),P("Vishnu Vinod","WK","India",30,76),
    P("Upendra Yadav","WK","India",30,75),P("Luvnith Sisodia","WK","India",30,75),P("Robin Minz","WK","India",30,76),P("Gurjapneet Singh","BOWL","India",30,77),
    P("Arshad Khan","AR","India",30,77),P("Naman Dhir","AR","India",30,78),P("Shams Mulani","AR","India",30,77),P("Tanush Kotian","AR","India",30,77)
  );
  LEAGUES.bbl.players.push(
    P("Henry Hunt","BAT","Australia",42000,77),P("Jake Weatherald","BAT","Australia",75000,81),P("Caleb Jewell","BAT","Australia",42000,78),P("Mac Wright","BAT","Australia",42000,77),
    P("Tim Ward","BAT","Australia",42000,77),P("Charlie Wakim","BAT","Australia",42000,76),P("Lawrence Neil-Smith","AR","Australia",42000,77),P("Gabe Bell","BOWL","Australia",42000,77),
    P("Iain Carlisle","BOWL","Australia",42000,76),P("Patrick Dooley","BOWL","Australia",42000,78),P("Matt Renshaw","BAT","Australia",75000,81),P("Bryce Street","BAT","Australia",42000,77),
    P("Hugo Burdon","BAT","Australia",42000,76),P("Jack Wood","AR","Australia",42000,76),P("Gurinder Sandhu","BOWL","Australia",42000,78),P("Liam Guthrie","BOWL","Australia",42000,77),
    P("Hamish McKenzie","BOWL","Australia",42000,76),P("Keaton Critchell","AR","Australia",42000,76),P("Teague Wyllie","BAT","Australia",42000,77),P("Sam Fanning","BAT","Australia",42000,76)
  );
  LEAGUES.wbbl.players.push(
    P("Georgia Gall","BOWL","Australia",22000,75),P("Sophie Day","BOWL","Australia",30000,78),P("Rhianna Southby","WK","Australia",22000,75),
    P("Ella Briscoe","BAT","Australia",22000,75),P("Kate Pelle","WK","Australia",30000,78),P("Ebony Hoskin","BOWL","Australia",30000,78),P("Clare Webber","AR","Australia",22000,76),
    P("Sam Bates","BOWL","Australia",30000,78),P("Hannah Darlington","AR","Australia",40000,81),P("Olivia Porter","BOWL","Australia",22000,75),
    P("Frankie Nicklin","BOWL","Australia",22000,75),P("Georgia Redmayne","WK","Australia",40000,81),
  );

  // Remove deliberate placeholder duplicates if any slip in
  for (const l of Object.values(LEAGUES)) {
    const seen = new Set(); l.players = l.players.filter(p => !seen.has(p.n) && seen.add(p.n));
  }
  const api = { LEAGUES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.GAME_DATA = api;
})(typeof window !== "undefined" ? window : globalThis);
