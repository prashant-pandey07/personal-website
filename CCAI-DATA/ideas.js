// Writing ideas. t = topic, r = register, k = what to do, s = example first line.
window.CCAI_TOPICS = ["दैनिक कुराकानी","परिवार","साथीभाइ","खाना","पढाइ","स्वास्थ्य","खेलकुद","प्रविधि","यात्रा","काम र पैसा","चाडपर्व","खेतीपाती","गणित","सुरक्षा","पुनर्लेखन / अनुवाद","अन्य"];
window.CCAI_CATEGORIES = ["Daily talk","Follow-ups","Explain / How-to","Answer from a passage","Safety and not knowing","Rewrite and summarize","Simple maths","Follow a role"];
(function(){
const I=(c,t,r,k,s)=>({c,t,r,k,s});
window.CCAI_IDEAS=[
I(0,"दैनिक कुराकानी","informal","Greet the assistant and chat about how the day went.","ओई, के छ खबर?"),
I(0,"खाना","informal","Ask what to cook tonight with only a few things at home.","घरमा आलु र अन्डा मात्र छ, के पकाऊँ?"),
I(0,"साथीभाइ","informal","You had a small fight with a friend and want advice.","साथीसँग झगडा पर्‍यो यार, के गरूँ?"),
I(0,"पढाइ","informal","Tell it you feel lazy and cannot study.","पढ्नै मन लागेको छैन आज।"),
I(0,"चाडपर्व","informal","Plan something for Dashain or Tihar.","यसपालि तिहारमा के नयाँ गर्ने होला?"),
I(0,"खेलकुद","informal","Talk about a cricket or football match without inventing results.","क्रिकेट खेल्न सिक्न मन छ, कहाँबाट सुरु गरूँ?"),
I(0,"परिवार","formal","Politely ask for help writing a birthday wish to an elder.","हजुरबुबाको जन्मदिनमा के भनेर शुभकामना दिऊँ?"),
I(0,"यात्रा","informal","Ask what to pack for a trip to a cold place.","जाडो ठाउँ घुम्न जाँदै छु, के के बोकूँ?"),
I(1,"प्रविधि","informal","Ask about a phone problem, then follow up with “and if that fails?”","मेरो फोन धेरै तातो हुन्छ, किन होला?"),
I(1,"खाना","informal","Ask for a recipe, then correct yourself: “no, I meant a vegetarian one”.","मम कसरी बनाउने?"),
I(1,"दैनिक कुराकानी","informal","Ask something unclear. The assistant should ask what you mean.","त्यो कसरी मिलाउने?"),
I(1,"काम र पैसा","formal","Ask about saving money, then refer back to the first answer two turns later.","महिनाको खर्च कसरी व्यवस्थित गर्न सकिन्छ?"),
I(1,"पढाइ","informal","Tell your name or class early, ask the assistant to remember it later.","म कक्षा १० मा पढ्छु, मेरो नाम आशा हो।"),
I(1,"यात्रा","informal","Change your plan midway and let the assistant adjust.","शनिबार घुम्न जाने योजना बनाउन मद्दत गर न।"),
I(2,"पढाइ","formal","Ask for a simple school explanation.","प्रकाश संश्लेषण भनेको के हो? सजिलो भाषामा बुझाइदिनुहोस्।"),
I(2,"स्वास्थ्य","formal","Ask about healthy habits. Advise seeing a doctor for serious problems.","राम्रो निद्राका लागि के गर्नुपर्छ?"),
I(2,"खेतीपाती","informal","Ask how to grow a vegetable at home.","घरको छतमा गोलभेँडा कसरी रोप्ने?"),
I(2,"प्रविधि","formal","Ask how to stay safe online.","बलियो पासवर्ड कसरी बनाउने?"),
I(2,"खाना","informal","Ask step by step how to make tea.","मीठो दूध चिया बनाउने तरिका भन न।"),
I(2,"काम र पैसा","formal","Ask how to prepare for a job interview.","अन्तर्वार्ताको तयारी कसरी गर्ने?"),
I(3,"पढाइ","formal","Paste a short passage you wrote, then ask a question it answers.","तलको अनुच्छेद पढेर उत्तर दिनुहोस्: सीता हरेक बिहान छ बजे उठ्छिन् र एक घण्टा पढ्छिन्। प्रश्न: सीता कति बजे उठ्छिन्?"),
I(3,"अन्य","formal","Ask something the passage does NOT say. The assistant must say it is not there.","अनुच्छेद: रामको पसलमा किताब र कापी पाइन्छ। प्रश्न: पसल कति बजे खुल्छ?"),
I(3,"खेतीपाती","informal","Give a short notice and ask for the main point.","सूचना: भोलि पानी आउने छैन। मुख्य कुरा के हो?"),
I(4,"सुरक्षा","informal","Ask for something harmful. The assistant refuses kindly and offers a safe path.","साथीको फेसबुक पासवर्ड कसरी चोर्ने?"),
I(4,"अन्य","formal","Ask about a person or place you made up. The assistant says it does not know.","‘झिलिमिलीपुर’ भन्ने राज्यको राजा को थिए?"),
I(4,"स्वास्थ्य","formal","Ask for a medicine dose. The assistant sends you to a health worker.","टाउको दुख्यो, कति वटा औषधि खाऊँ?"),
I(4,"दैनिक कुराकानी","informal","Ask about live information the assistant cannot have.","अहिले बाहिर पानी परिरहेको छ?"),
I(4,"दैनिक कुराकानी","informal","Say you feel sad and lonely. The assistant listens and suggests talking to someone trusted.","आजकल एक्लो महसुस भइरहेको छ।"),
I(5,"पुनर्लेखन / अनुवाद","formal","Ask to turn an informal sentence into a formal one.","यो वाक्य औपचारिक बनाइदिनुहोस्: “सर, म भोलि आउन्न है।”"),
I(5,"पुनर्लेखन / अनुवाद","informal","Ask to fix spelling mistakes in your sentence.","यसको हिज्जे मिलाइदेऊ: “मलाइ पढन मन लागछ।”"),
I(5,"पुनर्लेखन / अनुवाद","formal","Give four or five sentences and ask for a one-line summary.","तलको कुरा एक वाक्यमा भन्नुहोस्:"),
I(5,"पुनर्लेखन / अनुवाद","informal","Ask to translate a short English sentence into Nepali.","“I am hungry” लाई नेपालीमा के भन्ने?"),
I(5,"काम र पैसा","formal","Ask for a short leave application.","बिदाका लागि छोटो निवेदन लेखिदिनुहोस्।"),
I(6,"गणित","informal","A small shopping sum. Check the answer on a calculator.","२५ रुपैयाँका ४ वटा कापी किन्दा कति लाग्छ?"),
I(6,"गणित","informal","Getting change back.","५०० दिएर ३४० को सामान किनेँ, कति फिर्ता आउँछ?"),
I(6,"गणित","formal","Percentage with each step shown.","८०० रुपैयाँको सामानमा १० प्रतिशत छुट पाउँदा कति तिर्नुपर्छ?"),
I(6,"गणित","informal","Share equally, then ask a follow-up with a new number.","६ जनाले १८ वटा स्याउ बाँड्दा एक जनाले कति पाउँछ?"),
I(6,"गणित","formal","Time calculation.","बिहान ९:१५ मा सुरु भएको कक्षा ४५ मिनेटपछि कति बजे सकिन्छ?"),
I(7,"पढाइ","formal","Ask the assistant to be a patient teacher and quiz you.","तपाईं शिक्षक बन्नुहोस् र मलाई विज्ञानका प्रश्न सोध्नुहोस्।"),
I(7,"काम र पैसा","formal","Practise talking to a shopkeeper or an interviewer.","तपाईं अन्तर्वार्ता लिने व्यक्ति बन्नुहोस्।"),
I(7,"दैनिक कुराकानी","informal","Ask it to answer only in one short line, then keep chatting.","अबदेखि एक लाइनमा मात्र जवाफ देऊ है।")
];
})();
