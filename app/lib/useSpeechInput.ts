// 음성 입력. 브라우저의 음성 인식(Web Speech API)으로 말한 내용을 글자로 바꾼다.
// Chrome·Edge·Safari에서 동작하고, 없는 브라우저에서는 supported가 false다.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// 브라우저마다 이름이 달라서 필요한 부분만 적어 둔다
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionClass = new () => Recognition;

function getRecognitionClass(): RecognitionClass | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionClass;
    webkitSpeechRecognition?: RecognitionClass;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "마이크를 쓸 수 있게 허락해 주세요",
  "service-not-allowed": "이 브라우저에서는 음성 입력을 쓸 수 없어요",
  "audio-capture": "마이크를 찾을 수 없어요",
  network: "인터넷 연결을 확인해 주세요",
};

/**
 * onText: 말이 끝나 확정된 글을 받는다.
 * interim: 아직 말하는 중인 글 (화면에 미리 보여 줄 때)
 */
export function useSpeechInput(onText: (text: string) => void) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => getRecognitionClass() !== undefined,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  });

  // 화면을 떠나면 듣기를 멈춘다
  useEffect(() => () => recognitionRef.current?.abort(), []);

  const start = () => {
    const Recognition = getRecognitionClass();
    if (!Recognition || recognitionRef.current) return;
    const recognition = new Recognition();
    recognition.lang = "ko-KR";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (e) => {
      let pending = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          if (text.trim()) onTextRef.current(text.trim());
        } else {
          pending += text;
        }
      }
      setInterim(pending);
    };
    recognition.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") {
        setError(ERROR_MESSAGES[e.error] ?? "음성을 알아듣지 못했어요");
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      setInterim("");
    };

    recognitionRef.current = recognition;
    setError("");
    setListening(true);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
    }
  };

  const stop = () => recognitionRef.current?.stop();

  const toggle = () => (recognitionRef.current ? stop() : start());

  return { supported, listening, interim, error, toggle, stop };
}
