import { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'en' | 'ta' | 'hi';

export type TranslationKeys = {
  welcome: string; chooseService: string; printDocument: string; priceList: string; transactions: string; help: string;
  uploadDocument: string; selectUploadMethod: string; phone: string; usb: string; scanQr: string; uploadFromUsb: string;
  documentInfo: string; fileName: string; document: string; pages: string; page: string; fileSize: string; continue: string; changeDocument: string;
  copies: string; numberOfCopies: string; next: string; back: string;
  printOptions: string; choosePrintOptions: string; selectPrintType: string; blackWhite: string; colour: string; total: string; totalPages: string; totalAmount: string; perPage: string; printType: string;
  printing: string; preparingDocument: string; sendingToPrinter: string; printingDocument: string; paymentSuccessful: string; jobStatus: string; retry: string; printerConnectionError: string;
  printComplete: string; documentReady: string; documentPrintedSuccessfully: string; collectDocument: string; receipt: string; transactionId: string; amountPaid: string; newPrint: string;
  language: string; selectYourLanguage: string; chooseLanguageHint: string; home: string; history: string; close: string; cancel: string;
  step1of4: string; step2of4: string; step3of4: string; step4of4: string;
  uploadWithPhone: string; scanQrToUpload: string; usbMachine: string; selectPdfUsb: string; uploadYourDocument: string; selectPdfDevice: string; tapSelectPdf: string; dragDrop: string; pdfOnly: string; uploading: string;
  sessionExpired: string; sessionExpiredText: string; generateNewQr: string; waitingDocument: string; sessionExpiresIn: string;
  transactionHistory: string; recentTransactions: string; noTransactions: string; completePrintToSee: string; copiesLabel: string; clearTransactions: string; backToHome: string;
  simplePricing: string; needHand: string; blackWhitePrice: string; colourPrice: string; a4Paper: string; included: string; help1: string; help2: string; help3: string; help4: string; helpDesk: string;
  yourSession: string; open24: string; fastSecure: string; returnHome: string;
};

const translations: Record<Language, TranslationKeys> = {
  en: {
    welcome:'WELCOME TO TAPGO', chooseService:'What would you like to do?', printDocument:'Print Document', priceList:'Price List', transactions:'Transactions', help:'Help',
    uploadDocument:'Upload Document', selectUploadMethod:'Select Upload Method', phone:'Phone', usb:'USB', scanQr:'Scan QR Code', uploadFromUsb:'Upload from USB',
    documentInfo:'Document Information', fileName:'File Name', document:'Document', pages:'Pages', page:'page', fileSize:'File Size', continue:'Continue', changeDocument:'Change Document',
    copies:'Number of Copies', numberOfCopies:'NUMBER OF COPIES', next:'Next', back:'Back', printOptions:'Print Options', choosePrintOptions:'Choose print options', selectPrintType:'Select how you want your document printed.', blackWhite:'Black & White', colour:'Colour', total:'Total', totalPages:'Total pages', totalAmount:'Total amount', perPage:'per page', printType:'Print type',
    printing:'Printing... Please wait...', preparingDocument:'Preparing your document', sendingToPrinter:'Sending to printer', printingDocument:'Printing your document', paymentSuccessful:'Payment successful', jobStatus:'Job status', retry:'Retry', printerConnectionError:'Printer connection error',
    printComplete:'Print complete', documentReady:'Document Ready', documentPrintedSuccessfully:'Your document has been printed successfully.', collectDocument:'Please collect your document', receipt:'Receipt', transactionId:'Transaction ID', amountPaid:'Amount paid', newPrint:'New print',
    language:'Language', selectYourLanguage:'Select Your Language', chooseLanguageHint:'Choose the language you want to use', home:'Home', history:'History', close:'Close', cancel:'Cancel',
    step1of4:'Step 1 of 4', step2of4:'Step 2 of 4', step3of4:'Step 3 of 4', step4of4:'Step 4 of 4', uploadWithPhone:'Upload with phone', scanQrToUpload:'Scan QR code to upload from your mobile', usbMachine:'USB / Machine', selectPdfUsb:'Select PDF from USB or this device', uploadYourDocument:'Upload your document', selectPdfDevice:'Select a PDF file from your device to print.', tapSelectPdf:'Tap to select a PDF file', dragDrop:'or drag and drop here', pdfOnly:'PDF files only', uploading:'Uploading...',
    sessionExpired:'Session expired', sessionExpiredText:'The upload session has expired. Please generate a new QR code.', generateNewQr:'Generate new QR', waitingDocument:'Waiting for document...', sessionExpiresIn:'Session expires in',
    transactionHistory:'Transaction history', recentTransactions:'Recent print transactions on this machine.', noTransactions:'No transactions yet. Complete a print to see it here.', completePrintToSee:'Complete a print to see it here.', copiesLabel:'copies', clearTransactions:'Clear all transactions', backToHome:'Back to home',
    simplePricing:'Simple pricing', needHand:'Need a hand?', blackWhitePrice:'₹ 5.00 / page', colourPrice:'₹ 10.00 / page', a4Paper:'A4 paper', included:'Included', help1:'1. Upload your PDF document via phone QR or USB.', help2:'2. Choose the number of copies and your print type.', help3:'3. Pay using the QR code on screen.', help4:'4. Collect your document when the green light appears.', helpDesk:'For assistance, call 1800-XEROX.',
    yourSession:'Your session', open24:'Open 24 hours', fastSecure:'Fast, secure printing whenever you need it.', returnHome:'Return home'
  },
  ta: {
    welcome:'TAPGO-க்கு வரவேற்கிறோம்', chooseService:'நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?', printDocument:'ஆவணத்தை அச்சிடுக', priceList:'விலை பட்டியல்', transactions:'பரிவர்த்தனைகள்', help:'உதவி',
    uploadDocument:'ஆவணத்தை பதிவேற்றவும்', selectUploadMethod:'பதிவேற்றும் முறையைத் தேர்ந்தெடுக்கவும்', phone:'தொலைபேசி', usb:'USB', scanQr:'QR குறியீட்டை ஸ்கேன் செய்யவும்', uploadFromUsb:'USB மூலம் பதிவேற்றவும்',
    documentInfo:'ஆவண விவரங்கள்', fileName:'கோப்பு பெயர்', document:'ஆவணம்', pages:'பக்கங்கள்', page:'பக்கம்', fileSize:'கோப்பு அளவு', continue:'தொடரவும்', changeDocument:'ஆவணத்தை மாற்றவும்',
    copies:'பிரதிகளின் எண்ணிக்கை', numberOfCopies:'பிரதிகளின் எண்ணிக்கை', next:'அடுத்து', back:'பின்செல்', printOptions:'அச்சிடும் விருப்பங்கள்', choosePrintOptions:'அச்சிடும் விருப்பங்களைத் தேர்ந்தெடுக்கவும்', selectPrintType:'உங்கள் ஆவணம் எவ்வாறு அச்சிடப்பட வேண்டும் என்பதைத் தேர்ந்தெடுக்கவும்.', blackWhite:'கருப்பு & வெள்ளை', colour:'வண்ணம்', total:'மொத்தம்', totalPages:'மொத்த பக்கங்கள்', totalAmount:'மொத்த தொகை', perPage:'ஒரு பக்கத்திற்கு', printType:'அச்சு வகை',
    printing:'அச்சிடப்படுகிறது... காத்திருக்கவும்...', preparingDocument:'உங்கள் ஆவணம் தயாராகிறது', sendingToPrinter:'அச்சுப்பொறிக்கு அனுப்பப்படுகிறது', printingDocument:'உங்கள் ஆவணம் அச்சிடப்படுகிறது', paymentSuccessful:'பணம் செலுத்துதல் வெற்றி', jobStatus:'பணி நிலை', retry:'மீண்டும் முயற்சி', printerConnectionError:'அச்சுப்பொறி இணைப்பு பிழை',
    printComplete:'அச்சிடுதல் முடிந்தது', documentReady:'ஆவணம் தயாராக உள்ளது', documentPrintedSuccessfully:'உங்கள் ஆவணம் வெற்றிகரமாக அச்சிடப்பட்டது.', collectDocument:'உங்கள் ஆவணத்தை பெற்றுக்கொள்ளவும்', receipt:'ரசீது', transactionId:'பரிவர்த்தனை ID', amountPaid:'செலுத்திய தொகை', newPrint:'புதிய அச்சு',
    language:'மொழி', selectYourLanguage:'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்', chooseLanguageHint:'நீங்கள் பயன்படுத்த விரும்பும் மொழியைத் தேர்ந்தெடுக்கவும்', home:'முகப்பு', history:'வரலாறு', close:'மூடு', cancel:'ரத்து செய்',
    step1of4:'படி 1 / 4', step2of4:'படி 2 / 4', step3of4:'படி 3 / 4', step4of4:'படி 4 / 4', uploadWithPhone:'தொலைபேசி மூலம் பதிவேற்றவும்', scanQrToUpload:'மொபைலில் இருந்து பதிவேற்ற QR குறியீட்டை ஸ்கேன் செய்யவும்', usbMachine:'USB / இயந்திரம்', selectPdfUsb:'USB அல்லது இந்த சாதனத்திலிருந்து PDF தேர்ந்தெடுக்கவும்', uploadYourDocument:'உங்கள் ஆவணத்தை பதிவேற்றவும்', selectPdfDevice:'அச்சிட உங்கள் சாதனத்திலிருந்து PDF கோப்பைத் தேர்ந்தெடுக்கவும்.', tapSelectPdf:'PDF கோப்பைத் தேர்ந்தெடுக்க தட்டவும்', dragDrop:'அல்லது இங்கே இழுத்து விடவும்', pdfOnly:'PDF கோப்புகள் மட்டும்', uploading:'பதிவேற்றப்படுகிறது...',
    sessionExpired:'அமர்வு காலாவதியானது', sessionExpiredText:'பதிவேற்ற அமர்வு காலாவதியானது. புதிய QR குறியீட்டை உருவாக்கவும்.', generateNewQr:'புதிய QR உருவாக்கவும்', waitingDocument:'ஆவணத்திற்காக காத்திருக்கிறது...', sessionExpiresIn:'அமர்வு முடிவதற்கு',
    transactionHistory:'பரிவர்த்தனை வரலாறு', recentTransactions:'இந்த இயந்திரத்தின் சமீபத்திய அச்சு பரிவர்த்தனைகள்.', noTransactions:'இதுவரை பரிவர்த்தனைகள் இல்லை. இங்கே பார்க்க ஒரு அச்சை முடிக்கவும்.', completePrintToSee:'இங்கே பார்க்க ஒரு அச்சை முடிக்கவும்.', copiesLabel:'பிரதிகள்', clearTransactions:'அனைத்து பரிவர்த்தனைகளையும் அழிக்கவும்', backToHome:'முகப்பிற்கு திரும்பவும்',
    simplePricing:'எளிய விலை', needHand:'உதவி தேவையா?', blackWhitePrice:'₹ 5.00 / பக்கம்', colourPrice:'₹ 10.00 / பக்கம்', a4Paper:'A4 காகிதம்', included:'சேர்க்கப்பட்டுள்ளது', help1:'1. தொலைபேசி QR அல்லது USB மூலம் PDF ஆவணத்தை பதிவேற்றவும்.', help2:'2. பிரதிகளின் எண்ணிக்கையையும் அச்சு வகையையும் தேர்ந்தெடுக்கவும்.', help3:'3. திரையில் உள்ள QR குறியீட்டைப் பயன்படுத்தி பணம் செலுத்தவும்.', help4:'4. பச்சை விளக்கு வந்ததும் உங்கள் ஆவணத்தை பெற்றுக்கொள்ளவும்.', helpDesk:'உதவிக்கு 1800-XEROX அழைக்கவும்.',
    yourSession:'உங்கள் அமர்வு', open24:'24 மணி நேரமும் திறந்திருக்கும்', fastSecure:'உங்களுக்கு தேவைப்படும் போது வேகமான, பாதுகாப்பான அச்சிடுதல்.', returnHome:'முகப்பிற்கு திரும்பவும்'
  },
  hi: {
    welcome:'TAPGO में आपका स्वागत है', chooseService:'आप क्या करना चाहते हैं?', printDocument:'दस्तावेज़ प्रिंट करें', priceList:'मूल्य सूची', transactions:'लेन-देन', help:'सहायता',
    uploadDocument:'दस्तावेज़ अपलोड करें', selectUploadMethod:'अपलोड करने का तरीका चुनें', phone:'फोन', usb:'USB', scanQr:'QR कोड स्कैन करें', uploadFromUsb:'USB से अपलोड करें',
    documentInfo:'दस्तावेज़ की जानकारी', fileName:'फ़ाइल का नाम', document:'दस्तावेज़', pages:'पृष्ठ', page:'पृष्ठ', fileSize:'फ़ाइल का आकार', continue:'जारी रखें', changeDocument:'दस्तावेज़ बदलें',
    copies:'प्रतियों की संख्या', numberOfCopies:'प्रतियों की संख्या', next:'आगे', back:'वापस', printOptions:'प्रिंट विकल्प', choosePrintOptions:'प्रिंट विकल्प चुनें', selectPrintType:'अपने दस्तावेज़ के प्रिंट का तरीका चुनें।', blackWhite:'ब्लैक एंड व्हाइट', colour:'रंगीन', total:'कुल', totalPages:'कुल पृष्ठ', totalAmount:'कुल राशि', perPage:'प्रति पृष्ठ', printType:'प्रिंट प्रकार',
    printing:'प्रिंट हो रहा है... कृपया प्रतीक्षा करें...', preparingDocument:'आपका दस्तावेज़ तैयार किया जा रहा है', sendingToPrinter:'प्रिंटर को भेजा जा रहा है', printingDocument:'आपका दस्तावेज़ प्रिंट हो रहा है', paymentSuccessful:'भुगतान सफल', jobStatus:'कार्य स्थिति', retry:'पुनः प्रयास', printerConnectionError:'प्रिंटर कनेक्शन त्रुटि',
    printComplete:'प्रिंट पूरा हुआ', documentReady:'दस्तावेज़ तैयार है', documentPrintedSuccessfully:'आपका दस्तावेज़ सफलतापूर्वक प्रिंट हो गया है।', collectDocument:'कृपया अपना दस्तावेज़ प्राप्त करें', receipt:'रसीद', transactionId:'लेन-देन ID', amountPaid:'भुगतान की गई राशि', newPrint:'नया प्रिंट',
    language:'भाषा', selectYourLanguage:'अपनी भाषा चुनें', chooseLanguageHint:'वह भाषा चुनें जिसका आप उपयोग करना चाहते हैं', home:'होम', history:'इतिहास', close:'बंद करें', cancel:'रद्द करें',
    step1of4:'चरण 1 / 4', step2of4:'चरण 2 / 4', step3of4:'चरण 3 / 4', step4of4:'चरण 4 / 4', uploadWithPhone:'फोन से अपलोड करें', scanQrToUpload:'मोबाइल से अपलोड करने के लिए QR कोड स्कैन करें', usbMachine:'USB / मशीन', selectPdfUsb:'USB या इस डिवाइस से PDF चुनें', uploadYourDocument:'अपना दस्तावेज़ अपलोड करें', selectPdfDevice:'प्रिंट करने के लिए अपने डिवाइस से PDF फ़ाइल चुनें।', tapSelectPdf:'PDF फ़ाइल चुनने के लिए टैप करें', dragDrop:'या यहाँ ड्रैग और ड्रॉप करें', pdfOnly:'केवल PDF फ़ाइलें', uploading:'अपलोड हो रहा है...',
    sessionExpired:'सत्र समाप्त हो गया', sessionExpiredText:'अपलोड सत्र समाप्त हो गया है। कृपया नया QR कोड बनाएं।', generateNewQr:'नया QR बनाएं', waitingDocument:'दस्तावेज़ की प्रतीक्षा...', sessionExpiresIn:'सत्र समाप्त होने में',
    transactionHistory:'लेन-देन इतिहास', recentTransactions:'इस मशीन पर हाल के प्रिंट लेन-देन।', noTransactions:'अभी कोई लेन-देन नहीं है। इसे यहाँ देखने के लिए एक प्रिंट पूरा करें।', completePrintToSee:'इसे यहाँ देखने के लिए एक प्रिंट पूरा करें।', copiesLabel:'प्रतियाँ', clearTransactions:'सभी लेन-देन साफ़ करें', backToHome:'होम पर वापस जाएँ',
    simplePricing:'सरल मूल्य', needHand:'मदद चाहिए?', blackWhitePrice:'₹ 5.00 / पृष्ठ', colourPrice:'₹ 10.00 / पृष्ठ', a4Paper:'A4 पेपर', included:'शामिल', help1:'1. फोन QR या USB के माध्यम से अपना PDF दस्तावेज़ अपलोड करें।', help2:'2. प्रतियों की संख्या और प्रिंट प्रकार चुनें।', help3:'3. स्क्रीन पर दिए QR कोड से भुगतान करें।', help4:'4. हरी बत्ती आने पर अपना दस्तावेज़ प्राप्त करें।', helpDesk:'सहायता के लिए 1800-XEROX पर कॉल करें।',
    yourSession:'आपका सत्र', open24:'24 घंटे खुला', fastSecure:'जब भी जरूरत हो तेज़ और सुरक्षित प्रिंटिंग।', returnHome:'होम पर वापस जाएँ'
  }
};

type LanguageContextType = { language: Language; setLanguage: (language: Language) => void; t: TranslationKeys };
const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');
  return <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
