"use client";

import { useEffect, useRef, useState } from "react";
import {
  SAMPLE_CLIENT_REQUEST,
  SAMPLE_TRIAGE_RESPONSE,
} from "@/lib/sample-response";
import { TriageResponseSchema, type TriageResponse } from "@/lib/schema";
import { InputPane } from "./InputPane";
import { TriagePreview } from "./TriagePreview";

const validatedSample = TriageResponseSchema.parse(SAMPLE_TRIAGE_RESPONSE);

/**
 * Main interactive workspace: pairs InputPane with TriagePreview using the
 * validated sample response.
 */
export function BriefReadyWorkspace() {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TriageResponse | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triageHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleUseSample = () => {
    setInputText(SAMPLE_CLIENT_REQUEST);
  };

  const handleAnalyse = () => {
    if (!inputText.trim() || isLoading) {
      return;
    }

    setIsLoading(true);
    timerRef.current = setTimeout(() => {
      setResult(validatedSample);
      setIsLoading(false);
      requestAnimationFrame(() => {
        triageHeadingRef.current?.focus();
      });
    }, 350);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 md:items-start">
      <InputPane
        value={inputText}
        onChange={setInputText}
        onAnalyse={handleAnalyse}
        onUseSample={handleUseSample}
        isLoading={isLoading}
      />
      <TriagePreview
        result={result}
        isLoading={isLoading}
        headingRef={triageHeadingRef}
      />
    </div>
  );
}
