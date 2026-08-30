import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LanguageScreen } from '@/components/LanguageScreen';
import { LanguageProvider, useLanguage } from '@/LanguageContext';

import { CircleHelp, FileText, History, Printer, Tag } from 'lucide-react';
import type {
  MachineState,
  PrintType,
  Screen,
  Transaction,
  UploadedDocument,
} from '@/types';
import { calculateAmount, calculateTotalPages, formatRupees } from '@/utils/pricing';
import { processPdf } from '@/utils/pdfUtils';
import { saveTransaction } from '@/services/transactionService';
import {
  createUploadSession,
  deleteUploadSession,
  downloadSessionFile,
  uploadSessionFile,
  supabase,
  type UploadSession,
} from '@/lib/supabase';
import {
  createPrintJob,
  sendToBridge,
} from '@/services/printJobService';
import { Header } from '@/components/Header';
import { Sidebar, TopBar } from '@/components/Layout';
import { UploadMethod } from '@/components/UploadMethod';
import { QrUploadScreen } from '@/components/QrUploadScreen';
import { DocumentUpload } from '@/components/DocumentUpload';
import { DocumentInfo } from '@/components/DocumentInfo';
import { CopySelector } from '@/components/CopySelector';
import { PrintOptions } from '@/components/PrintOptions';
import { PaymentScreen } from '@/components/PaymentScreen';
import { PrintingScreen } from '@/components/PrintingScreen';
import { PrintComplete } from '@/components/PrintComplete';
import { TransactionHistory } from '@/components/TransactionHistory';
import MobileUploadPage from '@/components/MobileUploadPage';
import type { PrintJob } from '@/types';

type Modal = 'price' | 'help' | null;

function App() {
  const [showLanguageScreen, setShowLanguageScreen] = useState(true);

  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);

    window.addEventListener('hashchange', onHashChange);

    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

 const mobileMatch = hash.match(/^#\/mobile-upload\/(.+)$/);

  if (mobileMatch) {
    return <MobileUploadPage sessionId={mobileMatch[1]} />;
  }

  return (
    <LanguageProvider>
      {showLanguageScreen ? (
        <LanguageScreen
          onSelect={() => setShowLanguageScreen(false)}
        />
      ) : (
        <Kiosk
          onChangeLanguage={() => setShowLanguageScreen(true)}
        />
      )}
    </LanguageProvider>
  );
}

function Kiosk({
  onChangeLanguage,
}: {
  onChangeLanguage: () => void;
}) {
  const { t } = useLanguage();

  const [machineState, setMachineState] =
    useState<MachineState>('IDLE');

  const [screen, setScreen] =
    useState<Screen>('welcome');
  const [document, setDocument] = useState<UploadedDocument | null>(null);
  const [copies, setCopies] = useState(1);
  const [printType, setPrintType] = useState<PrintType>('bw');
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [uploadSession, setUploadSession] = useState<UploadSession | null>(null);
  const [dbJobId, setDbJobId] = useState<string | null>(null);
  const [dbFilePath, setDbFilePath] = useState<string | null>(null);
  const cleanupRef = useRef<(() => Promise<void>) | null>(null);

  const totalPages = useMemo(
    () => document ? calculateTotalPages(document.pages, copies) : 0,
    [document, copies]
  );
  const amount = useMemo(
    () => calculateAmount(totalPages, printType),
    [totalPages, printType]
  );

  const goHome = useCallback(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    setScreen('welcome');
    setMachineState('IDLE');
    setDocument(null);
    setCopies(1);
    setPrintType('bw');
    setPrintJob(null);
    setUploadSession(null);
    setDbJobId(null);
    setDbFilePath(null);
  }, []);

  const handlePrintDocument = () => {
    setScreen('upload-method');
    setMachineState('DOCUMENT_SELECTED');
  };

  const handleStartQrUpload = async () => {
    const session = await createUploadSession();
    if (!session) return;
    setUploadSession(session);
    setScreen('qr-upload');
  };

  const handleQrReceived = async (session: UploadSession) => {
    setUploadSession(session);
    cleanupRef.current = async () => {
      await deleteUploadSession(session.id, session.file_path);
    };
    let file: File | null = null;
    if (session.file_path) {
      const blob = await downloadSessionFile(session.file_path);
      if (blob) {
        file = new File([blob], session.file_name ?? 'document.pdf', { type: 'application/pdf' });
      }
    }
    const doc = file ? await processPdf(file) : {
      file: null,
      name: session.file_name ?? 'document.pdf',
      size: session.file_size ?? 0,
      pages: 0,
      status: 'Error' as const,
      error: 'Could not download the uploaded file.',
    };
    setDocument(doc);
    if (doc.status === 'Ready to print' && session.file_path) {
      const jobId = await createPrintJob({
        fileName: doc.name,
        filePath: session.file_path,
        copies: 1,
        printType: 'bw',
        pageCount: doc.pages,
        totalPages: doc.pages,
        amount: calculateAmount(doc.pages, 'bw'),
      });
      if (jobId) {
        setDbJobId(jobId);
        setDbFilePath(session.file_path);
      }
    }
    setScreen('document-info');
    setMachineState('DOCUMENT_READY');
  };

  const handleUsbUpload = () => {
    setScreen('usb-upload');
  };

  const handleUsbUploaded = async (doc: UploadedDocument) => {
    if (doc.status === 'Error') {
      setDocument(doc);
      setScreen('usb-upload');
      setMachineState('ERROR');
      return;
    }
    setDocument(doc);
    let filePath: string | null = null;
    if (doc.file) {
      const session = await createUploadSession();
      if (session) {
        const updated = await uploadSessionFile(session.id, doc.file);
        if (updated?.file_path) {
          filePath = updated.file_path;
          setDbFilePath(filePath);
          cleanupRef.current = async () => {
            await deleteUploadSession(session.id, filePath);
          };
        }
      }
    }
    if (filePath) {
      const jobId = await createPrintJob({
        fileName: doc.name,
        filePath,
        copies: 1,
        printType: 'bw',
        pageCount: doc.pages,
        totalPages: doc.pages,
        amount: calculateAmount(doc.pages, 'bw'),
      });
      if (jobId) setDbJobId(jobId);
    }
    setScreen('document-info');
    setMachineState('DOCUMENT_READY');
  };

  const handleChangeDocument = () => {
    setDocument(null);
    setScreen('upload-method');
    setMachineState('DOCUMENT_SELECTED');
  };

  const handleContinueFromInfo = () => {
    setCopies(1);
    setScreen('copies');
  };

  const handleCopiesNext = () => {
    setScreen('options');
    setMachineState('OPTIONS_SELECTED');
  };

  const handleOptionsNext = () => {
    if (dbJobId) {
      supabase
        .from('print_jobs')
        .update({
          copies,
          colour: printType === 'colour',
          total_pages: totalPages,
          total_amount: amount,
        })
        .eq('id', dbJobId)
        .then(({ error }) => {
          if (error) console.error('Failed to update print job options:', error.message);
        });
    }
    setScreen('payment');
    setMachineState('PAYMENT_PENDING');
  };

  const handlePaySuccess = async (razorpayPaymentId: string, razorpayOrderId: string) => {
    if (!document) return;
    const job: PrintJob = {
      document,
      copies,
      printType,
      totalPages,
      amount,
      transactionId: razorpayPaymentId,
      jobId: dbJobId ?? undefined,
      filePath: dbFilePath,
      razorpayPaymentId,
      razorpayOrderId,
    };
    setPrintJob(job);
    setMachineState('PAYMENT_SUCCESS');

    if (dbJobId) {
      await sendToBridge(dbJobId);
    }

    setScreen('printing');
    setMachineState('PRINTING');
  };

  const handlePrintingComplete = () => {
    if (!printJob) return;
    const transaction: Transaction = {
      id: printJob.transactionId,
      datetime: new Date().toISOString(),
      filename: printJob.document.name,
      pages: printJob.document.pages,
      copies: printJob.copies,
      printType: printJob.printType,
      totalPages: printJob.totalPages,
      amount: printJob.amount,
      status: 'completed',
    };
    saveTransaction(transaction);
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    setMachineState('COMPLETED');
    setScreen('complete');
  };

  const handleCancelPayment = () => {
    setScreen('options');
    setMachineState('OPTIONS_SELECTED');
  };

  const goBack = () => {
    const previous: Partial<Record<Screen, Screen>> = {
      'upload-method': 'welcome',
      'qr-upload': 'upload-method',
      'usb-upload': 'upload-method',
      'document-info': 'upload-method',
      copies: 'document-info',
      options: 'copies',
      payment: 'options',
      history: 'welcome',
    };
    setScreen(previous[screen] ?? 'welcome');
  };

  const backDisabled = screen === 'welcome' || screen === 'printing' || screen === 'complete' || screen === 'qr-upload';

  return (
    <main className="min-h-screen bg-[#dce6f0] px-4 py-5 text-[#142b49] sm:px-8 sm:py-8">
   <section className="mx-auto flex min-h-[calc(100vh-40px)] w-full max-w-[1180px] flex-col overflow-hidden rounded-[28px] border border-white/70 bg-[#f7f9fc] shadow-[0_24px_70px_rgba(24,51,81,0.2)] sm:min-h-[calc(100vh-64px)]">

  <Header onChangeLanguage={onChangeLanguage} />

  <div className="flex flex-1 flex-col lg:flex-row">
          <Sidebar screen={screen} />
          <div className="flex flex-1 flex-col">
            <TopBar screen={screen} onBack={goBack} onHome={goHome} backDisabled={backDisabled} />
            <div className="flex flex-1 items-center justify-center p-5 sm:p-10">
              {screen === 'welcome' && (
                <Welcome
                  onPrint={handlePrintDocument}
                  onPrice={() => setModal('price')}
                  onHelp={() => setModal('help')}
                  onHistory={() => setScreen('history')}
                />
              )}
              {screen === 'upload-method' && (
                <UploadMethod onQr={handleStartQrUpload} onUsb={handleUsbUpload} />
              )}
              {screen === 'qr-upload' && uploadSession && (
                <QrUploadScreen
                  session={uploadSession}
                  onReceived={handleQrReceived}
                  onCancel={goHome}
                  onRegenerate={handleStartQrUpload}
                />
              )}
              {screen === 'usb-upload' && (
                <DocumentUpload onUploaded={handleUsbUploaded} onCancel={() => setScreen('upload-method')} />
              )}
              {screen === 'document-info' && document && (
                <DocumentInfo
                  document={document}
                  onContinue={handleContinueFromInfo}
                  onChange={handleChangeDocument}
                />
              )}
              {screen === 'copies' && document && (
                <CopySelector
                  copies={copies}
                  setCopies={setCopies}
                  pages={document.pages}
                  onNext={handleCopiesNext}
                />
              )}
              {screen === 'options' && (
                <PrintOptions
                  printType={printType}
                  setPrintType={setPrintType}
                  pages={document?.pages ?? 0}
                  copies={copies}
                  onNext={handleOptionsNext}
                />
              )}
              {screen === 'payment' && (
                <PaymentScreen
                  amount={amount}
                  jobId={dbJobId}
                  documentName={document?.name ?? 'Unknown'}
                  copies={copies}
                  totalPages={totalPages}
                  printType={printType}
                  onPaySuccess={handlePaySuccess}
                  onCancel={handleCancelPayment}
                />
              )}
              {screen === 'printing' && printJob && (
                <PrintingScreen job={printJob} jobId={dbJobId} onComplete={handlePrintingComplete} />
              )}
              {screen === 'complete' && printJob && (
                <PrintComplete job={printJob} onNewPrint={goHome} />
              )}
              {screen === 'history' && (
                <TransactionHistory onBack={goHome} />
              )}
            </div>
          </div>
        </div>
              <footer className="flex items-center justify-between bg-[#102e52] px-5 py-3 text-[11px] font-bold text-white/85 sm:px-8">
        <span>
          {new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>

        <span>{t.helpDesk.replace("For assistance, call ", "Help desk · ").replace("உதவிக்கு ", "உதவி · ").replace("सहायता के लिए ", "सहायता · ")}</span>

        <span>
          {new Date().toLocaleDateString('en-GB')}
        </span>
      </footer>
    </section>

    {modal && (
      <ModalContent
        type={modal}
        onClose={() => setModal(null)}
      />
    )}
  </main>
);
}

function Welcome({
  onPrint,
  onPrice,
  onHelp,
  onHistory,
}: {
  onPrint: () => void;
  onPrice: () => void;
  onHelp: () => void;
  onHistory: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="w-full max-w-3xl text-center">
      <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-[#e4f0fd] text-[#1764bd]">
        <Printer size={31} />
      </div>
      <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">{t.welcome}</p>
      <h2 className="text-3xl font-extrabold tracking-tight text-[#112f53] sm:text-5xl">{t.chooseService}</h2>
      <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[#71859a]">{t.selectPdfDevice}</p>
      <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ActionCard
  icon={<FileText />}
  label={t.printDocument}
  detail={t.selectPdfDevice}
  onClick={onPrint}
  primary
/>

<ActionCard
  icon={<Tag />}
  label={t.priceList}
  detail={t.priceList}
  onClick={onPrice}
/>

<ActionCard
  icon={<History />}
  label={t.transactions}
  detail={t.history}
  onClick={onHistory}
/>

<ActionCard
  icon={<CircleHelp />}
  label={t.help}
  detail={t.help}
  onClick={onHelp}
/>
      </div>
    </div>
  );
}

function ActionCard({
  icon,
  label,
  detail,
  onClick,
  primary = false,
}: {
  icon: React.ReactNode;
  label: string;
  detail: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`group rounded-2xl border p-5 text-left transition duration-200 hover:-translate-y-1 hover:shadow-xl ${primary ? 'border-[#1764bd] bg-[#1764bd] text-white shadow-lg shadow-[#1764bd]/20' : 'border-[#d5e0eb] bg-white text-[#173a63] hover:border-[#91bde9]'}`}
    >
      <span className={`mb-7 grid h-11 w-11 place-items-center rounded-xl ${primary ? 'bg-white/15' : 'bg-[#edf5fd] text-[#1764bd]'}`}>
        {icon}
      </span>
      <span className="block text-base font-extrabold">{label}</span>
      <span className={`mt-1 block text-xs ${primary ? 'text-white/70' : 'text-[#8596a8]'}`}>{detail}</span>
    </button>
  );
}

function ModalContent({ type, onClose }: { type: Exclude<Modal, null>; onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="fixed inset-0 z-10 grid place-items-center bg-[#0b2440]/50 p-5 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1c67bb]">TapGo</p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#112f53]">{type === 'price' ? t.simplePricing : t.needHand}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-[#6e8297] hover:bg-[#eef4f9]" aria-label={t.close}>✕</button>
        </div>
        {type === 'price' ? (
          <div className="mt-6 divide-y divide-[#e3ebf2] rounded-xl border border-[#dce5ee]">
            {[[t.blackWhite, t.blackWhitePrice], [t.colour, t.colourPrice], [t.a4Paper, t.included]].map(([name, value]) => (
              <div className="flex justify-between p-4 text-sm" key={name}>
                <span className="font-semibold text-[#5e7690]">{name}</span>
                <strong className="text-[#173a63]">{value}</strong>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-3 text-sm leading-6 text-[#617991]">
            <p>{t.help1}</p>
            <p>{t.help2}</p>
            <p>{t.help3}</p>
            <p>{t.help4}</p>
            <p className="rounded-xl bg-[#eef6fd] p-4 font-semibold text-[#315879]">{t.helpDesk}</p>
          </div>
        )}
        <button onClick={onClose} className="mt-6 rounded-xl border border-[#a9bed2] bg-white px-6 py-3.5 text-sm font-extrabold text-[#1764bd] transition hover:bg-[#edf5fd]">
          {t.close}
        </button>
      </div>
    </div>
  );
}

export default App;
