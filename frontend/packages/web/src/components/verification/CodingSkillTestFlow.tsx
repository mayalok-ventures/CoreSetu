import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  FiCode, FiPlay, FiCheckCircle, FiXCircle, FiClock, 
  FiAlertTriangle, FiSend, FiAward, FiMessageSquare, FiInfo 
} from 'react-icons/fi';

// ---------------------------------------------------------------------------
// Types & Interfaces
// ---------------------------------------------------------------------------
type Language = 'python' | 'javascript' | 'java' | 'cpp';
type Step = 'test' | 'results';

interface TestCaseResult {
  id: number;
  input: string;
  expected: string;
  actual: string;
  passed: boolean;
}

interface ResultsData {
  score: number;
  testCasesPassed: number;
  totalTestCases: number;
  codeQualityScore: number;
  timeTakenMinutes: number;
  feedback: string;
  trustScoreImpact: number;
}

// Map languages to Monaco language IDs and boilerplate
const languageConfig: Record<Language, { id: string; name: string; boilerplate: string }> = {
  python: {
    id: 'python',
    name: 'Python',
    boilerplate: 'def two_sum(nums, target):\n    # Write your code here\n    pass\n'
  },
  javascript: {
    id: 'javascript',
    name: 'JavaScript',
    boilerplate: '/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nfunction twoSum(nums, target) {\n    // Write your code here\n}\n'
  },
  java: {
    id: 'java',
    name: 'Java',
    boilerplate: 'class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your code here\n        return new int[]{};\n    }\n}\n'
  },
  cpp: {
    id: 'cpp',
    name: 'C++',
    boilerplate: '#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your code here\n        return {};\n    }\n};\n'
  }
};

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function CodingSkillTestFlow() {
  const [step, setStep] = useState<Step>('test');
  
  // Editor State
  const [language, setLanguage] = useState<Language>('python');
  const [code, setCode] = useState(languageConfig.python.boilerplate);
  
  // Test Controls State
  const [timeRemaining, setTimeRemaining] = useState(45 * 60); // 45 minutes in seconds
  const [isTesting, setIsTesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<TestCaseResult[] | null>(null);
  const [hasRun, setHasRun] = useState(false);
  
  // Results State
  const [finalResults, setFinalResults] = useState<ResultsData | null>(null);

  // Anti-cheat State
  const [tabSwitches, setTabSwitches] = useState(0);
  const [showCheatWarning, setShowCheatWarning] = useState(false);

  // ---------------------------------------------------------------------------
  // Anti-Cheat & Timer Hooks
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // Tab switch detection
    const handleVisibilityChange = () => {
      if (document.hidden && step === 'test') {
        setTabSwitches(prev => prev + 1);
        setShowCheatWarning(true);
      }
    };

    // Right-click prevention
    const handleContextMenu = (e: MouseEvent) => {
      if (step === 'test') {
        e.preventDefault();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [step]);

  // Timer countdown
  useEffect(() => {
    if (step !== 'test') return;
    
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitFinalAnswer(); // Auto-submit on timeout
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [step]);

  // Handle Language Change
  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value as Language;
    setLanguage(newLang);
    setCode(languageConfig[newLang].boilerplate);
    setTestResults(null);
    setHasRun(false);
  };

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------
  const runCode = async () => {
    setIsTesting(true);
    setTestResults(null);
    
    try {
      // POST to /api/verify/skill/submit-code/ (Mocked)
      await new Promise(resolve => setTimeout(resolve, 1500)); // Network delay
      
      // Mock Results
      const mockResults: TestCaseResult[] = [
        { id: 1, input: 'nums = [2,7,11,15], target = 9', expected: '[0,1]', actual: '[0,1]', passed: true },
        { id: 2, input: 'nums = [3,2,4], target = 6', expected: '[1,2]', actual: '[1,2]', passed: true },
        { id: 3, input: 'nums = [3,3], target = 6', expected: '[0,1]', actual: '[]', passed: false },
      ];
      
      setTestResults(mockResults);
      setHasRun(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTesting(false);
    }
  };

  const submitFinalAnswer = async () => {
    setIsSubmitting(true);
    try {
      // Final POST to finalize test (Mocked)
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setFinalResults({
        score: 85,
        testCasesPassed: 2,
        totalTestCases: 3,
        codeQualityScore: 92, // From LLM
        timeTakenMinutes: Math.floor((45 * 60 - timeRemaining) / 60),
        feedback: "Your solution demonstrates a solid understanding of array traversal. However, the current approach is O(n^2). Consider using a Hash Map to store previously seen complements to achieve an optimal O(n) time complexity. Code readability is excellent with appropriate naming conventions.",
        trustScoreImpact: 220
      });
      setStep('results');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Formatting Helpers
  // ---------------------------------------------------------------------------
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const isLowTime = timeRemaining <= 5 * 60; // Under 5 minutes

  // ---------------------------------------------------------------------------
  // Render: Results Screen
  // ---------------------------------------------------------------------------
  if (step === 'results' && finalResults) {
    return (
      <div className="w-full max-w-4xl mx-auto bg-surface-raised border border-navy-800 rounded-2xl overflow-hidden shadow-2xl p-8 animate-fade-in text-text-primary">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-brand-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-brand-500/50">
            <FiCheckCircle className="w-10 h-10 text-brand-500" />
          </div>
          <h2 className="text-3xl font-heading font-bold mb-2">Simulation Complete</h2>
          <p className="text-text-muted">Your coding assessment has been evaluated.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-navy p-6 rounded-xl border border-navy-800 text-center">
            <div className="text-sm text-text-muted mb-1">Total Score</div>
            <div className="text-4xl font-bold text-text-primary">{finalResults.score}<span className="text-lg text-text-muted">/100</span></div>
          </div>
          <div className="bg-navy p-6 rounded-xl border border-navy-800 text-center">
            <div className="text-sm text-text-muted mb-1">Test Cases</div>
            <div className="text-4xl font-bold text-text-primary">{finalResults.testCasesPassed}<span className="text-lg text-text-muted">/{finalResults.totalTestCases}</span></div>
          </div>
          <div className="bg-navy p-6 rounded-xl border border-navy-800 text-center">
            <div className="text-sm text-text-muted mb-1">Code Quality (LLM)</div>
            <div className="text-4xl font-bold text-text-primary">{finalResults.codeQualityScore}<span className="text-lg text-text-muted">/100</span></div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-trustGold/10 to-transparent border border-trustGold/30 rounded-xl p-6 mb-10 flex items-start gap-4">
          <div className="p-3 bg-trustGold/20 rounded-lg text-trustGold mt-1">
            <FiAward className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-trustGold mb-1">Trust Score Updated</h3>
            <p className="text-sm text-text-primary">
              Passing this simulation has added <strong className="text-brand-400">+{finalResults.trustScoreImpact} points</strong> to your CoreSetu Trust Profile.
            </p>
          </div>
        </div>

        <div className="bg-navy rounded-xl border border-navy-800 p-6 mb-8">
          <div className="flex items-center gap-2 text-brand-400 font-bold mb-4 border-b border-navy-800 pb-3">
            <FiMessageSquare /> AI Evaluator Feedback
          </div>
          <p className="text-sm text-text-muted leading-relaxed">
            {finalResults.feedback}
          </p>
        </div>

        <button 
          onClick={() => window.location.href = '/dashboard/verify'}
          className="w-full py-4 bg-navy-800 hover:bg-navy-700 text-text-primary font-bold rounded-lg transition-colors border border-navy-600"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render: Coding Test Interface
  // ---------------------------------------------------------------------------
  return (
    <div className="h-[90vh] min-h-[600px] w-full bg-surface-raised border border-navy-800 rounded-xl overflow-hidden flex flex-col shadow-2xl text-text-primary">
      
      {/* Anti-Cheat Warning Modal */}
      {showCheatWarning && (
        <div className="fixed inset-0 z-50 bg-surface-dark/90 flex items-center justify-center p-4">
          <div className="bg-surface-raised border border-red-500 rounded-xl p-8 max-w-md w-full text-center shadow-[0_0_50px_rgba(239,68,68,0.2)]">
            <FiAlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Tab Switch Detected</h3>
            <p className="text-text-muted mb-6 text-sm">
              Leaving the test window is recorded by our anti-cheat system and will negatively impact your final trust score. 
              {tabSwitches > 1 ? ` This is warning #${tabSwitches}.` : ''}
            </p>
            <button 
              onClick={() => setShowCheatWarning(false)}
              className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-lg transition-colors"
            >
              I Understand, Return to Test
            </button>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <header className="bg-navy border-b border-navy-800 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-500/20 text-brand-500 rounded-lg flex items-center justify-center">
            <FiCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-heading font-bold">Two Sum</h1>
            <p className="text-xs text-text-muted">Algorithms • Medium</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className={`flex items-center gap-2 font-mono text-lg font-bold px-4 py-2 rounded-lg border ${
            isLowTime ? 'bg-red-500/10 text-red-500 border-red-500/50 animate-pulse' : 'bg-navy-800 text-text-primary border-navy-700'
          }`}>
            <FiClock /> {formatTime(timeRemaining)}
          </div>
          
          <button 
            onClick={submitFinalAnswer}
            disabled={!hasRun || isSubmitting}
            className="flex items-center gap-2 bg-brand-500 hover:bg-brand-600 disabled:bg-navy-700 disabled:text-text-muted text-surface-dark font-bold px-6 py-2 rounded-lg transition-colors"
          >
            {isSubmitting ? 'Submitting...' : <>Submit <FiSend /></>}
          </button>
        </div>
      </header>

      {/* Main Split Layout */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Panel: Problem Statement */}
        <div className="w-1/3 min-w-[300px] border-r border-navy-800 bg-navy p-6 overflow-y-auto">
          <h2 className="text-xl font-bold mb-4">Problem Statement</h2>
          <div className="prose prose-invert prose-sm max-w-none text-text-muted">
            <p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return indices of the two numbers such that they add up to <code>target</code>.</p>
            <p>You may assume that each input would have exactly one solution, and you may not use the same element twice.</p>
            <p>You can return the answer in any order.</p>
            
            <h3 className="text-text-primary font-bold mt-6 mb-2">Example 1:</h3>
            <pre className="bg-navy-800 p-3 rounded-lg text-xs">
              <strong>Input:</strong> nums = [2,7,11,15], target = 9{'\n'}
              <strong>Output:</strong> [0,1]{'\n'}
              <strong>Explanation:</strong> Because nums[0] + nums[1] == 9, we return [0, 1].
            </pre>

            <h3 className="text-text-primary font-bold mt-6 mb-2">Constraints:</h3>
            <ul className="list-disc pl-5">
              <li><code>2 {"<="} nums.length {"<="} 10<sup>4</sup></code></li>
              <li><code>-10<sup>9</sup> {"<="} nums[i] {"<="} 10<sup>9</sup></code></li>
              <li><code>-10<sup>9</sup> {"<="} target {"<="} 10<sup>9</sup></code></li>
            </ul>
          </div>

          {/* Guidelines block */}
          <div className="mt-8 bg-electric-500/10 border border-electric-500/20 p-4 rounded-lg flex gap-3 text-sm">
            <FiInfo className="text-electric-500 w-5 h-5 shrink-0" />
            <p className="text-electric-100">
              Your code will be evaluated for time/space complexity by our LLM in addition to passing test cases. Try to find the most optimal solution.
            </p>
          </div>
        </div>

        {/* Right Panel: Editor & Runner */}
        <div className="w-2/3 flex flex-col bg-surface-dark">
          
          {/* Editor Toolbar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-navy-800 bg-navy">
            <select 
              value={language} 
              onChange={handleLanguageChange}
              className="bg-navy-800 border border-navy-700 text-sm rounded-md px-3 py-1.5 focus:outline-none focus:border-brand-500"
            >
              {Object.values(languageConfig).map(lang => (
                <option key={lang.id} value={lang.id}>{lang.name}</option>
              ))}
            </select>

            <button 
              onClick={runCode}
              disabled={isTesting}
              className="flex items-center gap-2 text-sm bg-navy-700 hover:bg-navy-600 text-text-primary px-4 py-1.5 rounded-md transition-colors"
            >
              {isTesting ? 'Running...' : <><FiPlay className="text-electric-500" /> Run Code</>}
            </button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1 relative">
            <Editor
              height="100%"
              language={languageConfig[language].id}
              theme="vs-dark"
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                lineHeight: 24,
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                contextmenu: false, // Additional anti-cheat
              }}
            />
          </div>

          {/* Test Results Panel */}
          <div className={`border-t border-navy-800 bg-navy flex flex-col transition-all duration-300 ${testResults ? 'h-64' : 'h-12'}`}>
            <div className="px-4 py-3 text-sm font-bold text-text-muted flex items-center border-b border-navy-800">
              Terminal / Test Results
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {!testResults ? (
                <div className="text-text-muted text-sm italic opacity-50 flex h-full items-center justify-center">
                  Run your code to see test case results here.
                </div>
              ) : (
                testResults.map(test => (
                  <div key={test.id} className={`p-3 rounded-lg border text-sm ${test.passed ? 'bg-green-500/10 border-green-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                    <div className="flex items-center gap-2 font-bold mb-2">
                      {test.passed ? <FiCheckCircle className="text-green-500" /> : <FiXCircle className="text-red-500" />}
                      <span className={test.passed ? 'text-green-400' : 'text-red-400'}>Test Case {test.id}</span>
                    </div>
                    <div className="grid grid-cols-[80px_1fr] gap-1 text-xs text-text-muted font-mono bg-surface-dark p-2 rounded">
                      <div>Input:</div><div className="text-text-primary">{test.input}</div>
                      <div>Expected:</div><div className="text-text-primary">{test.expected}</div>
                      <div>Actual:</div><div className={test.passed ? "text-green-400" : "text-red-400"}>{test.actual}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
