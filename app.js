(function () {
  "use strict";

  /* =========================================================================
   * 1. 명확히 분리된 점수 기준 및 위험 요소 설정 (추후 테스트 조정 가능)
   * ========================================================================= */
  const RISK_THRESHOLDS_DEFAULT = Object.freeze({
    medium: 30, // 0 ~ (medium - 1): LOW
    high: 60    // medium ~ (high - 1): MEDIUM, high ~ 100: HIGH
  });

  const riskThresholds = {
    medium: RISK_THRESHOLDS_DEFAULT.medium,
    high: RISK_THRESHOLDS_DEFAULT.high
  };

  const EXAMPLE_POSTING = Object.freeze({
    country: "태국",
    company: "",
    role: "한국어 콘텐츠 관리자",
    salary: "월급 5,000달러",
    workplace: "태국 방콕 (상세 근무지 입국 후 안내)",
    visa: "입국 후 안내",
    terms: "숙소와 항공료 무료 제공, 경력 무관, 채용 확정 후 여권 제출 및 회사 지정 항공편 입국",
    text: "태국 방콕에서 근무할 한국어 콘텐츠 관리자를 모집합니다. 월급 5,000달러, 숙소와 항공료 무료 제공. 경력 무관. 채용 확정 후 여권을 제출하고 회사에서 지정한 항공편으로 입국해야 합니다. 비자와 근무지는 입국 후 안내합니다."
  });

  // 정적 참고 정보 (실시간 범죄 DB 연동 아님 - 프로토타입 안내용, 전 세계 국가 균형 안내)
  const COUNTRY_REFERENCE_INFO = Object.freeze({
    "미국": "프로토타입 참고 안내: 미국 정식 취업 시에는 H-1B, L-1, E-2, O-1, J-1 등 직무에 맞는 합법 비자 스폰서십 절차가 필요합니다. ESTA(무비자 전자여행허가)나 관광비자 입국 후 근무를 제안하는 공고는 위법 소지가 있으므로 주의하세요.",
    "캐나다": "프로토타입 참고 안내: 캐나다 정식 취업 시 LMIA 기반 취업비자(Work Permit) 또는 워킹홀리데이 등 적법 체류 자격 여부를 출국 전에 확인하세요.",
    "호주": "프로토타입 참고 안내: 호주 취업 시 TSS(482) 등 고용주 후원 취업비자 또는 워킹홀리데이 비자 요건을 확인하고, 비자 비용 선납이나 급여 현금 지급 조건이 없는지 점검하세요.",
    "영국": "프로토타입 참고 안내: 영국 정식 취업에는 Skilled Worker Visa 등 스폰서 라이선스 보유 기업의 CoS(Certificate of Sponsorship) 발급 절차가 일반적입니다.",
    "독일": "프로토타입 참고 안내: 독일 및 EU 취업 시 EU Blue Card 또는 취업 거주허가(Employment Residence Permit) 절차를 공식 기업 계약서와 함께 확인하세요.",
    "프랑스": "프로토타입 참고 안내: 프랑스 정식 취업 시 OFII 취업허가 및 장기 취업비자(Talent Passport, Salarié 등) 발급 절차를 사전에 확인하세요.",
    "기타 유럽": "프로토타입 참고 안내: 해당 유럽 국가의 정식 노동허가(Work Permit) 및 거주비자 발급 요건을 주한 해당국 대사관 안내로 확인하세요.",
    "일본": "프로토타입 참고 안내: 일본 정식 취업 시 '기술·인문지식·국제업무' 등 취로비자(재류자격인정증명서 COE 발급) 절차가 일반적입니다. 단기체류(무비자) 입국 후 근무 제안에 주의하세요.",
    "중국": "프로토타입 참고 안내: 중국 취업 시 Z비자(취업비자) 및 외국인 취업허가 통지서 절차가 일반적입니다. 정상 기업 채용이라도 관광·상용 비자 선입국 요청은 피하고 정식 비자 절차를 확인하세요.",
    "싱가포르": "프로토타입 참고 안내: 싱가포르 정식 취업 시 Employment Pass(EP) 또는 S Pass 등 MOM(노동부) 공식 취업 패스 승인 여부를 출국 전 확인하세요.",
    "태국": "프로토타입 참고 안내: 태국 현지 정식 취업 시에는 Non-B 비자 및 워크퍼밋(노동허가) 발급 절차가 일반적입니다. 공식 법인과 정식 비자가 확인된 채용이라면 정상 절차에 따라 출국 전 서류를 확인하세요.",
    "베트남": "프로토타입 참고 안내: 베트남 정식 취업 시 노동허가서(Work Permit) 및 상용/취업 비자(DN·LD)·임시거주증(TRC) 발급 절차를 공식 계약서와 함께 확인하세요.",
    "필리핀": "프로토타입 참고 안내: 필리핀 정식 취업에는 9G 취업비자 및 외국인 고용허가(AEP) 절차가 활용됩니다. 공식 기업의 정식 절차 여부와 계약 조건을 출국 전 확인하세요.",
    "말레이시아": "프로토타입 참고 안내: 말레이시아 정식 취업 시 Employment Pass(EP) 승인 절차를 확인하고, 관광비자 입국 후 현지 전환을 권유하는 경우 주의하세요.",
    "인도네시아": "프로토타입 참고 안내: 인도네시아 정식 취업 시 RPTKA 승인 기반 취업비자(VITAS) 및 체류허가(KITAS) 발급 절차를 출국 전 확인하세요.",
    "캄보디아": "프로토타입 참고 안내: 캄보디아에서 합법적으로 근무하려면 현지 법인 실체와 정식 취업비자(E-비자 연장 및 노동허가서) 절차를 사전에 확인하고, 외교부 해외안전여행 공지를 함께 참고하는 것이 좋습니다.",
    "라오스": "프로토타입 참고 안내: 라오스 현지 근무 시 정식 등록 법인 여부와 노동허가서 발급 절차를 확인하고, 외곽·국경 지역 이동 조건이 있는 경우 사전에 공식 경로를 검증하세요.",
    "미얀마": "프로토타입 참고 안내: 미얀마는 지역별 여행경보 단계가 다를 수 있으므로 출국 전 외교부 해외안전여행 지역별 경보 여부와 합법 체류 요건을 반드시 확인하세요.",
    "아랍에미리트(UAE)": "프로토타입 참고 안내: UAE 정식 취업 시 고용주 스폰서십 기반 취업 비자(Employment Visa) 및 에미레이트 ID 절차를 확인하고, 여권 원본을 회사가 보관하지 않는지 확인하세요.",
    "기타": "프로토타입 참고 안내: 해당 국가의 정식 취업비자 요건과 주재국 대한민국 공관의 안전 공지를 출국 전 확인하면 더욱 안전하게 해외 취업을 준비할 수 있습니다."
  });

  // 주요 가중치 위험 요소 6개 (합계 100점, 항목당 최대 1회만 반영)
  const WEIGHTED_FACTOR_CONFIG = [
    {
      id: "DEPOSIT_OR_PERSONAL_ACCOUNT",
      name: "선입금 및 개인 계좌 송금 요구",
      weight: 25,
      severity: "높음",
      whyDangerous: "정상적인 기업 채용은 구직자에게 보증금·수속비·항공권 예치금 선납이나 개인 명의 계좌·가상자산 지갑으로의 송금을 요구하지 않습니다. 금전 편취 후 연락 두절 또는 부당한 채무 속박으로 이어질 위험이 큽니다.",
      verifyAction: "어떠한 명목(비자비, 보증금, 교육비, 티켓 선납)으로도 선입금이나 개인 계좌·암호화폐 송금 요구가 없는지 확인하세요."
    },
    {
      id: "PASSPORT_SUBMISSION",
      name: "여권 원본 제출 및 보관 요구",
      weight: 20,
      severity: "높음",
      whyDangerous: "여권 원본을 회사나 중개인이 수거·보관하면 구직자의 자유로운 이동과 귀국이 제한되며, 인신매매 및 감금·강제노역 범죄에서 가장 빈번하게 악용되는 통제 수단입니다.",
      verifyAction: "여권 원본은 본인이 직접 소지할 수 있는지 확인하고, 비자 신청용으로도 사본 또는 공식 기관 직접 제출만 허용되는지 서면으로 확인하세요."
    },
    {
      id: "UNCLEAR_VISA",
      name: "비자 및 취업 허가 정보 불명확",
      weight: 15,
      severity: "높음",
      whyDangerous: "관광비자·무비자 입국 후 현지에서 비자를 전환해 준다는 안내는 불법 체류 및 불법 취업 상태로 이어져 구직자가 현지 법적 보호를 받지 못하고 협박에 취약해지게 만듭니다.",
      verifyAction: "해당 국가의 정식 취업비자(예: Z비자, Non-B, 9G, 워크퍼밋) 명칭과 출국 전 발급 절차를 회사 측 공식 문서와 주한 해당국 대사관 안내로 확인하세요."
    },
    {
      id: "MISSING_WORKPLACE",
      name: "구체적인 근무지 정보 부재",
      weight: 15,
      severity: "높음",
      whyDangerous: "실제 사무실 도로명·건물명·사업장 주소를 숨기거나 '입국 후 안내'로 미루는 경우, 구직자를 사전에 고지하지 않은 외곽·국경·폐쇄 시설로 이동시킬 위험이 있습니다.",
      verifyAction: "실제 근무하게 될 사무실의 영문/현지어 도로명 주소, 건물명, 부서 연락처를 사전에 확보하고 공식 법인 소재지와 일치하는지 확인하세요."
    },
    {
      id: "FORCED_TRAVEL_ROUTE",
      name: "회사 지정 항공편 및 이동 경로 강요",
      weight: 15,
      severity: "높음",
      whyDangerous: "본인이 항공권을 선택하지 못하게 하고 회사가 지정한 항공편이나 특정 픽업 차량·국경 육로 이동을 강제하는 것은 입국 직후 구직자의 동선을 통제하고 고립시키는 전형적인 수법입니다.",
      verifyAction: "항공권을 본인이 직접 예매·변경할 수 있는지, 입국 공항과 숙소·근무지 간 이동 경로가 사전에 투명하게 공개되는지 확인하세요."
    },
    {
      id: "ABNORMAL_HIGH_SALARY",
      name: "비정상적으로 높은 급여",
      weight: 10,
      severity: "보통",
      whyDangerous: "현지 시장 임금 수준이나 요구 직무·경력에 비해 과도하게 높은 급여와 무료 숙식·항공권 혜택을 함께 제시하는 방식은 위험 신호를 가리고 빠른 출국을 유도하는 미끼로 자주 쓰입니다.",
      verifyAction: "동일 국가·동일 직무의 평균 급여 수준과 비교하고, 기본급·수당 구조와 세금·공제 조건을 서면 급여 명세 기준으로 확인하세요."
    }
  ];

  // 보조 위험 신호 4개 (초기 점수 0점 반영, 별도 분석 출력)
  const AUXILIARY_FACTOR_CONFIG = [
    {
      id: "LOW_QUALIFICATION_BAR",
      name: "경력이나 자격 조건이 지나치게 낮은 채용 조건",
      weight: 0,
      severity: "보통",
      whyDangerous: "해외 근무·고수익을 내세우면서도 경력·학력·현지어·직무 역량을 전혀 요구하지 않거나 즉시 출국을 재촉한다면 정상적인 전문 인력 채용이 아닐 가능성이 있습니다.",
      verifyAction: "실제 직무 내용과 KPI, 현지 언어 및 업무 역량이 왜 불필요한지 구체적인 채용 사유를 확인하세요."
    },
    {
      id: "UNVERIFIABLE_COMPANY",
      name: "회사의 법적 등록 여부 확인 어려움",
      weight: 0,
      severity: "보통",
      whyDangerous: "법인명·사업자등록번호·공식 홈페이지 도메인이 없거나 기업 실체를 숨기면 분쟁이나 피해 발생 시 법적 책임을 물을 주체를 특정할 수 없습니다.",
      verifyAction: "회사의 정확한 영문/현지 법인명, 법인 등록번호, 공식 도메인 이메일 및 실제 운영 이력을 공식 채널로 교차 확인하세요."
    },
    {
      id: "MISSING_WRITTEN_CONTRACT",
      name: "서면 근로계약서 부재",
      weight: 0,
      severity: "보통",
      whyDangerous: "출국 전 서면 근로계약서를 교부하지 않거나 '현지 도착 후 작성'을 요구하면 입국 후 급여 삭감, 강제 초과근무, 위약금 청구에 대응하기 어렵습니다.",
      verifyAction: "출국 전 사용자·근로자 쌍방 서명(날인)이 포함된 국문 또는 영문 서면 근로계약서 사본을 반드시 수령하고 조건을 검토하세요."
    },
    {
      id: "INFORMAL_MESSENGER_RECRUIT",
      name: "개인 메신저를 통한 비공식적인 채용 진행",
      weight: 0,
      severity: "참고",
      whyDangerous: "공식 기업 이메일이나 채용 시스템 없이 텔레그램·익명 오픈채팅·개인 SNS 계정만으로 면접과 합격을 진행하면 추적이 어렵고 사칭 위험이 높습니다.",
      verifyAction: "채용 담당자의 공식 회사 도메인 이메일, 대표 전화번호, 공식 채용 공고 페이지가 존재하는지 확인하세요."
    }
  ];

  /* =========================================================================
   * 2. DOM 헬퍼 및 보안 유틸리티 (XSS 방지: 신뢰할 수 없는 입력의 HTML/JS 실행 차단)
   * ========================================================================= */
  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (key === "className") {
          node.className = value;
        } else if (key === "textContent") {
          node.textContent = value;
        } else if (key === "dataset" && typeof value === "object") {
          for (const [dk, dv] of Object.entries(value)) {
            node.dataset[dk] = dv;
          }
        } else if (key.startsWith("on") && typeof value === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (value !== null && value !== undefined) {
          node.setAttribute(key, String(value));
        }
      }
    }
    if (children !== undefined && children !== null) {
      const list = Array.isArray(children) ? children : [children];
      for (const child of list) {
        if (child === null || child === undefined) continue;
        if (typeof child === "string" || typeof child === "number") {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      }
    }
    return node;
  }

  function createSvgIcon(paths, size = 16, strokeColor = "currentColor") {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", strokeColor);
    svg.setAttribute("stroke-width", "2.2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    for (const p of paths) {
      const shape = document.createElementNS(svgNS, p.tag || "path");
      for (const [k, v] of Object.entries(p)) {
        if (k !== "tag") shape.setAttribute(k, v);
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  /* =========================================================================
   * 3. 문맥 기반 규칙 탐지 엔진 (Context-Aware Rule-Based Detector)
   * ========================================================================= */
  function splitIntoClauses(text) {
    if (!text) return [];
    return text
      .split(/(?<=[.!?。\n])\s*|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function normalizeInputPayload(raw) {
    const country = raw.country === "기타" && raw.customCountry.trim()
      ? `기타 (${raw.customCountry.trim()})`
      : raw.country;

    const segments = [];
    if (raw.company.trim()) segments.push({ source: "회사명 입력란", text: raw.company.trim() });
    if (raw.role.trim()) segments.push({ source: "모집 직무 입력란", text: raw.role.trim() });
    if (raw.salary.trim()) segments.push({ source: "급여 입력란", text: raw.salary.trim() });
    if (raw.workplace.trim()) segments.push({ source: "근무지 입력란", text: raw.workplace.trim() });
    if (raw.visa.trim()) segments.push({ source: "비자·취업허가 입력란", text: raw.visa.trim() });
    if (raw.terms.trim()) segments.push({ source: "기타 채용 조건 입력란", text: raw.terms.trim() });
    if (raw.text.trim()) segments.push({ source: "채용 공고 본문", text: raw.text.trim() });

    const combinedText = segments.map((s) => s.text).join("\n");
    const clauses = [];
    for (const seg of segments) {
      for (const clause of splitIntoClauses(seg.text)) {
        clauses.push({ source: seg.source, text: clause });
      }
    }

    return {
      ...raw,
      resolvedCountry: country,
      segments,
      combinedText,
      clauses
    };
  }

  function findMatchingClauses(clauses, includePatterns, excludePatterns = []) {
    const matched = [];
    for (const clauseObj of clauses) {
      const t = clauseObj.text;
      const isExcluded = excludePatterns.some((rx) => rx.test(t));
      if (isExcluded) continue;
      for (const rx of includePatterns) {
        const m = t.match(rx);
        if (m) {
          matched.push({
            source: clauseObj.source,
            clause: t,
            phrase: m[0]
          });
          break;
        }
      }
    }
    return matched;
  }

  function hasVerifiableCorporateSignals(payload) {
    const { company, combinedText } = payload;
    const hasCompanyName = Boolean(company.trim() && !/비공개|미공개|미정|없음|모름/i.test(company));
    const hasCorpMarker = /㈜|\(주\)|주식회사|유한회사|Co\.,?\s*Ltd|Inc\.|Corp\.|LLC|Pte\.?\s*Ltd|GmbH|사업자등록|법인등록|공식\s*홈페이지|채용\s*홈페이지|채용\s*포털|잡코리아|사람인|원티드|링크드인|LinkedIn/i.test(combinedText);
    const hasOfficialEmail = /[a-zA-Z0-9._%+-]+@(?!gmail\.com|naver\.com|daum\.net|hanmail\.net|kakao\.com|nate\.com|hotmail\.com|yahoo\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/i.test(combinedText);
    const hasStructuredHiring = /(서류\s*전형|서류전형|1차\s*면접|2차\s*면접|실무\s*면접|임원\s*면접|화상\s*면접|인적성|정규직\s*채용|주재원)/i.test(combinedText);
    const hasRealSkillBar = /(경력\s*[1-9]\d*\s*년|학사\s*이상|대졸\s*이상|관련\s*전공|자격증|비즈니스\s*(?:영어|중국어|현지어)|어학\s*능력|포트폴리오)/i.test(combinedText);

    return {
      hasCompanyIdentity: hasCompanyName || hasCorpMarker || hasOfficialEmail,
      hasOfficialChannel: hasOfficialEmail || /공식\s*(?:홈페이지|채용\s*홈페이지|채용\s*포털|이메일)|잡코리아|사람인|원티드|링크드인|LinkedIn/i.test(combinedText),
      hasStructuredHiring,
      hasRealSkillBar,
      isCredibleCorporateAd: (hasCompanyName || hasCorpMarker || hasOfficialEmail) && (hasStructuredHiring || hasRealSkillBar || hasOfficialEmail)
    };
  }

  function evaluateSalaryContext(payload) {
    const salaryText = [payload.salary, payload.text, payload.terms].filter(Boolean).join("\n");
    const clauses = splitIntoClauses(salaryText);
    const corpSignals = hasVerifiableCorporateSignals(payload);
    const hasLowSkillClaim = /(?:경력|학력|외국어|언어)\s*(?:무관|불필요)|초보\s*가능|무경력/i.test(payload.combinedText);

    // Negation / realistic disclaimers
    const excludeRx = [
      /면접\s*후\s*협의/i,
      /경력에\s*따라\s*협의/i,
      /현지\s*평균\s*급여/i,
      /회사\s*내규에\s*따름/i
    ];

    // Detect high numerical amounts & suspicious claims
    const matches = [];
    for (const clause of clauses) {
      if (excludeRx.some((rx) => rx.test(clause))) continue;

      // USD / 달러 / 불 check (문맥 반영: 전문 경력직·공식 기업 채용은 정상 임금 폭을 넓게 허용)
      const usdPrefixMatch = clause.match(/(월급?|월\s*평균|보수|급여|pay|salary)?\s*(?:약\s*)?(\$|USD|미화)\s*(\d{1,3}(?:,\d{3})+|\d{3,6})/i);
      const usdSuffixMatch = clause.match(/(월급?|월\s*평균|보수|급여|pay|salary)?\s*(?:약\s*)?(\d{1,3}(?:,\d{3})+|\d{3,6})\s*(달러|불|USD|\$)/i);
      const usdMatch = usdSuffixMatch || usdPrefixMatch;
      if (usdMatch) {
        const rawNum = usdSuffixMatch ? usdMatch[2] : usdMatch[3];
        const val = Number(rawNum.replace(/,/g, ""));
        const isAnnual = /연봉|annual|per\s*year/i.test(clause);
        const monthlyUsd = isAnnual ? val / 12 : val;
        const thresholdUsd = (corpSignals.hasRealSkillBar && !hasLowSkillClaim) ? 6500 : 3000;
        if (monthlyUsd >= thresholdUsd) {
          matches.push({
            clause,
            phrase: usdMatch[0].trim(),
            reasonDetail: `월 환산 약 ${Math.round(monthlyUsd).toLocaleString("ko-KR")}달러 수준으로 제시됨`
          });
          continue;
        }
      }

      // KRW 만원 check (전문 경력·주재원 직무와 무경력·비공식 직무 구분)
      const krwManMatch = clause.match(/(월급?|월\s*수익|월\s*평균|주급|일당|연봉)?\s*(\d{1,4}(?:,\d{3})?)\s*만\s*원/i);
      if (krwManMatch) {
        const kind = krwManMatch[1] || "";
        const amount = Number(krwManMatch[2].replace(/,/g, ""));
        if (/일당/.test(kind) && amount >= 30) {
          matches.push({ clause, phrase: krwManMatch[0].trim(), reasonDetail: `일당 ${amount}만원 고액 제시` });
          continue;
        }
        if (/주급/.test(kind) && amount >= 150) {
          matches.push({ clause, phrase: krwManMatch[0].trim(), reasonDetail: `주급 ${amount}만원 고액 제시` });
          continue;
        }
        if (/연봉/.test(kind)) {
          const thresholdAnnual = (corpSignals.hasRealSkillBar && !hasLowSkillClaim) ? 11000 : 7000;
          if (amount >= thresholdAnnual) {
            matches.push({ clause, phrase: krwManMatch[0].trim(), reasonDetail: `요구 자격 대비 고액 연봉(${amount}만원) 제시` });
            continue;
          }
        } else {
          const thresholdMonthly = (corpSignals.hasRealSkillBar && !hasLowSkillClaim) ? 800 : 450;
          if (amount >= thresholdMonthly) {
            matches.push({ clause, phrase: krwManMatch[0].trim(), reasonDetail: `월 ${amount}만원 이상 고수익 제시` });
            continue;
          }
        }
      }

      // 억 단위 또는 고수익 보장 문구
      const eokOrHype = clause.match(/(월\s*천\s*만원|고수익\s*보장|초고수익|월\s*1,?000만원\s*이상|연봉\s*1억\s*이상)/i);
      if (eokOrHype) {
        matches.push({ clause, phrase: eokOrHype[0].trim(), reasonDetail: "비현실적 고수익 보장 문구 포함" });
      }
    }

    return matches;
  }

  function evaluateFactor(factorId, payload) {
    const { clauses, combinedText, company, workplace, visa, text } = payload;

    switch (factorId) {
      case "DEPOSIT_OR_PERSONAL_ACCOUNT": {
        const safeExclude = [
          /선입금\s*(?:이나\s*수수료(?:는|가)?\s*)?(?:일체\s*)?없/i,
          /수수료\s*(?:일체\s*)?없/i,
          /보증금\s*(?:일체\s*)?없/i,
          /개인\s*계좌\s*(?:입금|송금).*?(?:요구하지\s*않|없|금지)/i,
          /비용\s*전액\s*회사\s*부담/i
        ];
        const include = [
          /(?:선입금|보증금|예치금|착수금|수속비|비자비|교육비|항공권\s*예치).{0,18}(?:입금|송금|납부|지불|이체|먼저|선납)/i,
          /(?:입금|송금|이체|납부).{0,15}(?:선입금|보증금|예치금|수속비)/i,
          /개인\s*(?:명의\s*)?(?:계좌|통장).{0,18}(?:입금|송금|이체|지급)/i,
          /(?:타인|대포|담당자)\s*(?:명의\s*)?계좌/i,
          /(?:USDT|테더|코인|가상자산|암호화폐)\s*(?:지갑|주소)?(?:로|으로)?\s*(?:입금|송금|이체)/i
        ];
        const hits = findMatchingClauses(clauses, include, safeExclude);
        return buildFactorResult(factorId, hits.length > 0, hits, null);
      }

      case "PASSPORT_SUBMISSION": {
        const safeExclude = [
          /여권\s*사본만?\s*(?:제출|필요|첨부)/i,
          /여권\s*원본은?\s*본인이?\s*(?:직접\s*)?(?:소지|보관)/i,
          /여권\s*(?:보관|수거|압수).{0,10}(?:하지\s*않|없|금지)/i,
          /유효한?\s*여권\s*(?:소지자|보유자)/i
        ];
        const include = [
          /여권\s*(?:원본)?(?:을|를)?\s*(?:제출|보관|맡기|맡겨|수거|회수|압수|위탁|반납)/i,
          /(?:제출|보관|수거|회수|맡겨|맡기).{0,12}여권/i,
          /신분증.{0,8}여권.{0,12}(?:제출|보관|수거)/i
        ];
        const hits = findMatchingClauses(clauses, include, safeExclude);
        return buildFactorResult(factorId, hits.length > 0, hits, null);
      }

      case "UNCLEAR_VISA": {
        const corpSignals = hasVerifiableCorporateSignals(payload);
        const explicitUnsafeInclude = [
          /비자.{0,22}(?:입국\s*후|현지\s*도착\s*후|도착\s*후|추후|나중에|별도)\s*(?:안내|발급|전환|처리|진행)/i,
          /(?:관광\s*비자|단기\s*비자|단기\s*체류|무비자|전자\s*여행\s*허가|ETA|ESTA)(?:로|으로)?\s*(?:먼저\s*)?(?:입국|출국)/i,
          /(?:취업\s*비자|워크\s*퍼밋|노동\s*허가).{0,12}(?:불필요|없이|없음|미지원|미정|불가)/i,
          /비자\s*(?:미정|불명확|모름|정보\s*없음|미기재|추후\s*협의)/i
        ];
        const explicitHits = findMatchingClauses(clauses, explicitUnsafeInclude);
        if (explicitHits.length > 0) {
          return buildFactorResult(factorId, true, explicitHits, "비자 및 취업 허가 절차가 입국 후 안내·관광비자 입국 등 불명확하거나 위법 소지가 있는 방식으로 기재됨");
        }

        // 명시적으로 입력란에 불명확 표현을 적은 경우
        if (visa.trim() && /^(?:모름|미정|없음|미확인|추후)$/i.test(visa.trim())) {
          return buildFactorResult(
            factorId,
            true,
            [{ source: "비자·취업허가 입력란", clause: visa.trim(), phrase: "" }],
            "비자 및 취업 허가 여부가 미확인 또는 미정으로 입력됨"
          );
        }

        // 합법적 취업비자 언급 여부 점검 (단, 공식 기업 실체 및 정상 채용 절차가 확인되는 일반 공고 요약에서는 단순 생략만으로 위험 점수를 부과하지 않음)
        const validVisaMention = /(취업\s*비자|취로\s*비자|워킹\s*비자|워킹\s*홀리데이|워크\s*퍼밋|노동\s*허가|고용\s*허가|주재원\s*비자|정식\s*비자|합법\s*비자|비자\s*(?:정식\s*)?(?:발급|지원|스폰서|수속)|취업\s*허가|체류\s*자격|재류\s*자격|기술·인문지식·국제업무|Non-B|Z\s*비자|9G|E-\d|D-\d|H-1B|L-1|O-1|J-1|TSS|482|LMIA|COE|KITAS|TRC|EP|S\s*Pass|EU\s*Blue\s*Card|Skilled\s*Worker|Employment\s*Pass|Working\s*Holiday|work\s*visa|work\s*permit|visa\s*sponsor)/i.test(combinedText);
        if (!validVisaMention && !corpSignals.isCredibleCorporateAd) {
          return buildFactorResult(
            factorId,
            true,
            [{
              source: visa.trim() ? "비자·취업허가 입력란" : "공고 전체",
              clause: visa.trim() ? visa.trim() : "공식 기업·채용 절차 확인 없이 비자 및 취업 허가 정보가 누락됨",
              phrase: ""
            }],
            "공식 기업 정보나 정상 채용 절차가 확인되지 않은 상태에서 합법적 취업비자(워크퍼밋) 안내가 누락됨"
          );
        }
        return buildFactorResult(factorId, false, [], null);
      }

      case "MISSING_WORKPLACE": {
        const corpSignals = hasVerifiableCorporateSignals(payload);
        const explicitDeferInclude = [
          /근무지.{0,22}(?:입국\s*후|현지\s*도착\s*후|도착\s*후|추후|나중에|비공개|미공개|개별)\s*(?:안내|통보|배정|공개|공지)/i,
          /근무\s*장소.{0,15}(?:비공개|추후|입국\s*후)/i
        ];
        const explicitHits = findMatchingClauses(clauses, explicitDeferInclude);
        if (explicitHits.length > 0) {
          return buildFactorResult(factorId, true, explicitHits, "구체적인 근무지 주소를 사전에 공개하지 않고 입국 후 또는 추후 안내하도록 기재됨");
        }

        // 구체적 주소 또는 사업장 지구/지사 위치 확인
        const addressTarget = [workplace, text].filter(Boolean).join(" ");
        const hasConcreteAddress = /(\d+층|\d+호|타워|빌딩|플라자|센터|오피스|지사|본사|캠퍼스|로\s*\d+|길\s*\d+|번지|공단|산업단지|테크노파크|역\s*인근|BGC|CBD|푸동|마카티|Sukhumvit|Street|St\.|Road|Rd\.|Ave|Tower|Building|Floor|Suite|District|구\s+\S+동)/i.test(addressTarget);
        if (!hasConcreteAddress && !corpSignals.isCredibleCorporateAd) {
          return buildFactorResult(
            factorId,
            true,
            [{
              source: workplace.trim() ? "근무지 입력란" : "공고 전체",
              clause: workplace.trim() ? workplace.trim() : "구체적인 도로명·건물·사무실 주소 정보 부재",
              phrase: ""
            }],
            "공식 기업 실체 확인 없이 국가 또는 넓은 도시명만 언급되어 있고 실제 근무할 사무실 위치가 확인되지 않음"
          );
        }
        return buildFactorResult(factorId, false, [], null);
      }

      case "FORCED_TRAVEL_ROUTE": {
        const safeExclude = [
          /자유롭게\s*(?:항공편|항공권)\s*선택/i,
          /본인(?:이|의)?\s*(?:직접\s*)?(?:예매|선택)/i,
          /항공료\s*(?:실비\s*)?(?:지원|정산|무료\s*제공)/i
        ];
        const include = [
          /회사(?:에서)?\s*지정(?:한)?\s*(?:항공편|비행기|이동\s*경로|루트|차량)/i,
          /지정\s*(?:항공편|이동\s*경로|루트|편으로\s*입국)/i,
          /(?:항공편|이동\s*경로).{0,12}(?:강요|필수|변경\s*불가|따로\s*이동\s*불가|개별\s*입국\s*불가)/i,
          /(?:국경|육로|밀입국|야간\s*차량).{0,14}(?:이동|넘어|픽업)/i
        ];
        // 참고: "숙소와 항공료 무료 제공"과 "지정한 항공편으로 입국"이 한 문단에 함께 있을 수 있으므로 clause 단위로 판정
        const hits = findMatchingClauses(clauses, include, safeExclude);
        return buildFactorResult(factorId, hits.length > 0, hits, null);
      }

      case "ABNORMAL_HIGH_SALARY": {
        const salaryHits = evaluateSalaryContext(payload);
        return buildFactorResult(
          factorId,
          salaryHits.length > 0,
          salaryHits.map((h) => ({ source: "급여/본문", clause: h.clause, phrase: h.phrase })),
          salaryHits.length > 0 ? salaryHits.map((h) => h.reasonDetail).join(", ") : null
        );
      }

      /* 보조 위험 신호 4개 */
      case "LOW_QUALIFICATION_BAR": {
        const safeExclude = [
          /경력\s*[1-9]\d*\s*년\s*이상/i,
          /관련\s*(?:학위|자격증|전공)\s*필수/i
        ];
        const include = [
          /(?:경력|학력|나이|성별|외국어|언어)\s*(?:무관|불필요|안\s*봄|제한\s*없)/i,
          /(?:초보|무경력|누구나|비전공자)\s*(?:가능|환영)/i,
          /(?:면접|서류)\s*없이\s*(?:합격|채용|즉시\s*출국)/i,
          /당일\s*(?:합격|채용|출국)/i
        ];
        const hits = findMatchingClauses(clauses, include, safeExclude);
        return buildFactorResult(factorId, hits.length > 0, hits, null);
      }

      case "UNVERIFIABLE_COMPANY": {
        const corpSignals = hasVerifiableCorporateSignals(payload);
        const explicitVagueInclude = [
          /회사명\s*(?:비공개|미공개|추후\s*안내|면접\s*후\s*공개)/i,
          /법인\s*정보\s*(?:비공개|미기재)/i
        ];
        const explicitHits = findMatchingClauses(clauses, explicitVagueInclude);
        if (explicitHits.length > 0) {
          return buildFactorResult(factorId, true, explicitHits, "회사명 또는 법인 정보를 비공개로 안내함");
        }

        if (!corpSignals.hasCompanyIdentity) {
          return buildFactorResult(
            factorId,
            true,
            [{
              source: "회사명·법인 정보",
              clause: "구체적인 법인명, 사업자등록번호 또는 공식 기업 홈페이지 정보 미확인",
              phrase: ""
            }],
            "입력된 정보에서 법적 실체를 교차 검증할 수 있는 회사명·법인번호·공식 도메인이 확인되지 않음"
          );
        }
        return buildFactorResult(factorId, false, [], null);
      }

      case "MISSING_WRITTEN_CONTRACT": {
        const corpSignals = hasVerifiableCorporateSignals(payload);
        const explicitRiskInclude = [
          /(?:근로|고용)?계약서.{0,18}(?:입국\s*후|도착\s*후|현지에서|추후|나중에)\s*(?:작성|체결|서명)/i,
          /(?:구두\s*계약|계약서\s*없음|계약서\s*미작성)/i
        ];
        const explicitHits = findMatchingClauses(clauses, explicitRiskInclude);
        if (explicitHits.length > 0) {
          return buildFactorResult(factorId, true, explicitHits, "출국 전 서면 계약 대신 현지 도착 후 작성 또는 구두 계약을 안내함");
        }

        const hasWrittenContract = /(서면\s*(?:근로|고용)?계약서|표준\s*근로\s*계약서|근로\s*계약서|고용\s*계약서|정규직\s*계약|연봉\s*계약|근로\s*계약|Employment\s*Contract)/i.test(combinedText);
        if (!hasWrittenContract && !corpSignals.isCredibleCorporateAd) {
          return buildFactorResult(
            factorId,
            true,
            [{
              source: "채용 조건",
              clause: "출국 전 서면 근로계약서 체결·교부에 대한 명시적 안내 부재",
              phrase: ""
            }],
            "공고 내용에서 출국 전 서면 근로계약서 작성 및 교부 절차가 확인되지 않음"
          );
        }
        return buildFactorResult(factorId, false, [], null);
      }

      case "INFORMAL_MESSENGER_RECRUIT": {
        const safeExclude = [
          /공식\s*(?:채용\s*포털|이메일|홈페이지).*?로만\s*지원/i
        ];
        const include = [
          /(?:텔레그램|Telegram|오픈채팅|카톡\s*오픈|카카오톡\s*문의|카톡\s*지원|라인\s*\(?LINE\)?|왓츠앱|WhatsApp|위챗|WeChat|개인\s*DM|인스타\s*DM)/i,
          /(?:^|[\s(:])@[a-zA-Z0-9_]{4,}(?![.\w-]*\.[a-zA-Z]{2,})/
        ];
        const hits = findMatchingClauses(clauses, include, safeExclude);
        return buildFactorResult(factorId, hits.length > 0, hits, null);
      }

      default:
        return buildFactorResult(factorId, false, [], null);
    }
  }

  function buildFactorResult(factorId, detected, hits, customSummary) {
    const meta = [...WEIGHTED_FACTOR_CONFIG, ...AUXILIARY_FACTOR_CONFIG].find((f) => f.id === factorId);
    return {
      ...meta,
      detected,
      hits,
      customSummary
    };
  }

  function analyzePosting(rawInput) {
    const payload = normalizeInputPayload(rawInput);

    // 정보 충족도 판정 (너무 짧은 텍스트 및 핵심 항목 다수 누락 시)
    const nonEmptyFieldsCount = [
      payload.company,
      payload.role,
      payload.salary,
      payload.workplace,
      payload.visa,
      payload.terms
    ].filter((v) => v.trim().length > 0).length;
    const textLen = payload.text.trim().length;
    const isInsufficientInfo = textLen < 35 && nonEmptyFieldsCount < 3;

    const weightedResults = WEIGHTED_FACTOR_CONFIG.map((cfg) => evaluateFactor(cfg.id, payload));
    const auxiliaryResults = AUXILIARY_FACTOR_CONFIG.map((cfg) => evaluateFactor(cfg.id, payload));

    // 각 항목은 최대 1회만 점수 반영 (중복 합산 방지)
    const totalScore = weightedResults.reduce((acc, item) => {
      return acc + (item.detected ? item.weight : 0);
    }, 0);

    const level = classifyRiskLevel(totalScore);
    const triggeredWeightedCount = weightedResults.filter((r) => r.detected).length;
    const triggeredAuxCount = auxiliaryResults.filter((r) => r.detected).length;

    // 확인된 사실 vs 추가 검증 필요 사항 분리
    const confirmedFacts = [];
    const needVerification = [];

    const corpSignals = hasVerifiableCorporateSignals(payload);
    if (payload.resolvedCountry) {
      confirmedFacts.push(`입력된 근무 예정 국가: ${payload.resolvedCountry}`);
    }
    if (corpSignals.hasCompanyIdentity) {
      confirmedFacts.push("회사명, 법인 표기 또는 공식 도메인 등 기업 식별 정보가 공고에 포함됨");
    }
    if (corpSignals.hasStructuredHiring || corpSignals.hasRealSkillBar) {
      confirmedFacts.push("구체적 직무 역량·경력 요건 또는 정식 채용 전형 절차가 명시됨");
    }
    if (payload.url.trim()) {
      confirmedFacts.push(`참고용 입력 URL 기록됨 (단, 외부 웹페이지는 직접 수집·검증되지 않음)`);
    }

    for (const item of [...weightedResults, ...auxiliaryResults]) {
      if (item.detected) {
        const firstHit = item.hits[0];
        if (firstHit && firstHit.phrase) {
          confirmedFacts.push(`[${item.name}] 공고 내 관련 문구 확인됨: "${firstHit.clause}"`);
        } else {
          needVerification.push(`[${item.name}] 공고에서 명확한 정보가 확인되지 않아 직접 검증 필요`);
        }
      } else {
        needVerification.push(`[${item.name}] 공고 내 위험 문구는 미탐지되었으나 실제 계약·진행 과정에서 재확인 필요`);
      }
    }

    return {
      analyzedAt: new Date().toLocaleString("ko-KR"),
      payload,
      corpSignals,
      isInsufficientInfo,
      totalScore,
      level,
      thresholdsSnapshot: { ...riskThresholds },
      weightedResults,
      auxiliaryResults,
      triggeredWeightedCount,
      triggeredAuxCount,
      confirmedFacts,
      needVerification
    };
  }

  function classifyRiskLevel(score) {
    if (score >= riskThresholds.high) return "HIGH";
    if (score >= riskThresholds.medium) return "MEDIUM";
    return "LOW";
  }

  /* =========================================================================
   * 4. 안전한 근거 문구 하이라이트 렌더러 (DOM TextNode 기반, XSS 불가)
   * ========================================================================= */
  function buildHighlightedTextNode(text, weightedResults, auxiliaryResults) {
    const container = el("div", { className: "highlighted-posting" });
    if (!text.trim()) {
      container.appendChild(el("span", { style: "color: var(--slate-500);" }, "입력된 채용 공고 본문이 없어 세부 입력 항목을 기준으로 분석했습니다."));
      return container;
    }

    const ranges = [];
    const addMatchesFor = (results, isAux) => {
      for (const item of results) {
        if (!item.detected) continue;
        for (const hit of item.hits) {
          const target = hit.phrase || "";
          if (!target || target.length < 2) continue;
          let startIdx = 0;
          while (startIdx < text.length) {
            const found = text.indexOf(target, startIdx);
            if (found === -1) break;
            ranges.push({
              start: found,
              end: found + target.length,
              isAux,
              label: item.name
            });
            startIdx = found + target.length;
          }
        }
      }
    };

    addMatchesFor(weightedResults, false);
    addMatchesFor(auxiliaryResults, true);

    if (ranges.length === 0) {
      container.appendChild(document.createTextNode(text));
      return container;
    }

    // 겹치는 범위 병합 (주요 가중 항목 우선)
    ranges.sort((a, b) => a.start - b.start || (a.isAux ? 1 : -1));
    const merged = [];
    for (const r of ranges) {
      if (merged.length === 0) {
        merged.push({ ...r });
      } else {
        const prev = merged[merged.length - 1];
        if (r.start < prev.end) {
          prev.end = Math.max(prev.end, r.end);
          prev.isAux = prev.isAux && r.isAux;
        } else {
          merged.push({ ...r });
        }
      }
    }

    let cursor = 0;
    for (const seg of merged) {
      if (seg.start > cursor) {
        container.appendChild(document.createTextNode(text.slice(cursor, seg.start)));
      }
      const mark = el("mark", {
        className: seg.isAux ? "evidence-mark aux" : "evidence-mark",
        title: seg.label
      }, text.slice(seg.start, seg.end));
      container.appendChild(mark);
      cursor = seg.end;
    }
    if (cursor < text.length) {
      container.appendChild(document.createTextNode(text.slice(cursor)));
    }

    return container;
  }

  /* =========================================================================
   * 5. 결과 화면 렌더링 (8개 필수 섹션 순서 준수)
   * ========================================================================= */
  let lastReport = null;

  function getSummaryText(report) {
    const { level, totalScore, triggeredWeightedCount, triggeredAuxCount, isInsufficientInfo, payload, corpSignals } = report;
    const country = payload.resolvedCountry;
    let base = "";

    if (level === "HIGH") {
      base = `${country} 근무 공고 분석 결과, 주요 가중 위험 신호 ${triggeredWeightedCount}건(보조 신호 ${triggeredAuxCount}건)이 탐지되어 종합 위험 신호 점수 ${totalScore}점(HIGH)으로 분류되었습니다. 여권 제출, 입국 후 비자·근무지 안내, 지정 이동 경로 등 고위험 요소가 확인되어 출국 및 개인정보 제공을 즉시 보류하고 공식 검증이 필요합니다.`;
    } else if (level === "MEDIUM") {
      base = `${country} 근무 공고 분석 결과, 주요 위험 신호 ${triggeredWeightedCount}건(보조 신호 ${triggeredAuxCount}건)이 탐지되어 종합 위험 신호 점수 ${totalScore}점(MEDIUM)으로 분류되었습니다. 일부 필수 조건이 불명확하거나 추가 확인이 필요하므로, 근로계약서·비자·실제 근무지·법인 등록 정보를 검증한 뒤 진행하시기 바랍니다.`;
    } else {
      const positiveNote = corpSignals && corpSignals.isCredibleCorporateAd
        ? " 기업 식별 정보 및 정상적인 채용 절차 요소가 함께 확인되었으며,"
        : "";
      base = `${country} 근무 공고 분석 결과,${positiveNote} 현재 입력된 내용에서 탐지된 주요 위험 신호는 ${triggeredWeightedCount}건(보조 신호 ${triggeredAuxCount}건)으로 종합 위험 신호 점수 ${totalScore}점(LOW)입니다. 다만 탐지 점수가 낮다는 사실이 실제 안전성을 자동으로 보장하지는 않으므로 출국 전 기본 검증 체크리스트를 확인하시기 바랍니다.`;
    }

    if (isInsufficientInfo) {
      base += " 또한 현재 입력된 공고 정보가 매우 제한적이어서 '분석 정보 부족' 상태가 함께 표시되었습니다.";
    }
    return base;
  }

  function buildChecklistItems(report) {
    const detectedIds = new Set(
      [...report.weightedResults, ...report.auxiliaryResults]
        .filter((r) => r.detected)
        .map((r) => r.id)
    );

    const baseChecklist = [
      {
        id: "chk-company",
        title: "회사의 공식 홈페이지와 법인 등록 여부 확인",
        desc: "영문·현지 법인명, 사업자등록번호, 공식 도메인 이메일 및 실제 사업장 운영 여부를 공식 채널로 교차 확인하세요.",
        priority: detectedIds.has("UNVERIFIABLE_COMPANY") ? "우선 확인" : "필수 점검"
      },
      {
        id: "chk-workplace",
        title: "실제 근무지 주소 확인",
        desc: "구체적인 도로명·건물명·층수 등 실제 사무실 위치를 사전에 확보하고 해당 법인의 공식 주소와 일치하는지 확인하세요.",
        priority: detectedIds.has("MISSING_WORKPLACE") ? "우선 확인" : "필수 점검"
      },
      {
        id: "chk-visa",
        title: "취업 비자 발급 가능 여부 확인",
        desc: "관광·무비자 입국 안내를 거부하고, 해당 국가의 합법적 취업비자(워크퍼밋) 종류와 출국 전 정식 발급 절차를 대사관 안내와 대조하세요.",
        priority: detectedIds.has("UNCLEAR_VISA") ? "우선 확인" : "필수 점검"
      },
      {
        id: "chk-contract",
        title: "서면 근로계약서 확인",
        desc: "출국 전 급여·근무시간·직무·체류비 부담 주체·해지 조건이 명시된 서면 근로계약서를 수령해 검토하세요.",
        priority: detectedIds.has("MISSING_WRITTEN_CONTRACT") ? "우선 확인" : "필수 점검"
      },
      {
        id: "chk-passport",
        title: "여권 원본을 회사에 맡겨야 하는지 확인",
        desc: "여권 원본은 어떠한 경우에도 타인이나 회사에 보관·제출하지 않고 본인이 직접 소지할 수 있는지 확인하세요.",
        priority: detectedIds.has("PASSPORT_SUBMISSION") ? "긴급 확인" : "필수 점검"
      },
      {
        id: "chk-flight",
        title: "항공권을 독립적으로 구매하거나 귀국할 수 있는지 확인",
        desc: "회사 지정 항공편·육로 이동 강제 없이 본인이 항공권을 선택·변경하고 원할 때 자유롭게 귀국할 수 있는지 확인하세요.",
        priority: detectedIds.has("FORCED_TRAVEL_ROUTE") ? "우선 확인" : "필수 점검"
      },
      {
        id: "chk-deposit",
        title: "선입금 및 개인 계좌 송금 요구 여부 확인",
        desc: "수속비·보증금·비자비·교육비 명목의 선입금이나 개인 계좌·암호화폐 지갑 송금 요구가 없는지 확인하세요.",
        priority: detectedIds.has("DEPOSIT_OR_PERSONAL_ACCOUNT") ? "긴급 확인" : "필수 점검"
      }
    ];
    return baseChecklist;
  }

  function renderResults(report) {
    lastReport = report;
    const container = document.getElementById("resultsContainer");
    container.innerHTML = "";

    const level = report.level;
    const score = report.totalScore;
    const strokeColor = level === "HIGH" ? "#dc2626" : level === "MEDIUM" ? "#ea580c" : "#0284c7";

    /* --- 1. 종합 위험 점수 및 위험 수준 --- */
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - score / 100);

    const svgNS = "http://www.w3.org/2000/svg";
    const gaugeSvg = document.createElementNS(svgNS, "svg");
    gaugeSvg.setAttribute("class", "gauge-svg");
    gaugeSvg.setAttribute("viewBox", "0 0 160 160");
    gaugeSvg.setAttribute("role", "img");
    gaugeSvg.setAttribute("aria-label", `위험 신호 점수 100점 만점에 ${score}점`);

    const trackCircle = document.createElementNS(svgNS, "circle");
    trackCircle.setAttribute("class", "gauge-track");
    trackCircle.setAttribute("cx", "80");
    trackCircle.setAttribute("cy", "80");
    trackCircle.setAttribute("r", String(radius));

    const fillCircle = document.createElementNS(svgNS, "circle");
    fillCircle.setAttribute("class", "gauge-fill");
    fillCircle.setAttribute("cx", "80");
    fillCircle.setAttribute("cy", "80");
    fillCircle.setAttribute("r", String(radius));
    fillCircle.setAttribute("stroke", strokeColor);
    fillCircle.setAttribute("stroke-dasharray", String(circumference));
    fillCircle.setAttribute("stroke-dashoffset", String(dashOffset));
    fillCircle.setAttribute("transform", "rotate(-90 80 80)");

    const scoreText = document.createElementNS(svgNS, "text");
    scoreText.setAttribute("x", "80");
    scoreText.setAttribute("y", "82");
    scoreText.setAttribute("text-anchor", "middle");
    scoreText.setAttribute("class", "gauge-score-text");
    scoreText.textContent = String(score);

    const unitText = document.createElementNS(svgNS, "text");
    unitText.setAttribute("x", "80");
    unitText.setAttribute("y", "105");
    unitText.setAttribute("text-anchor", "middle");
    unitText.setAttribute("class", "gauge-unit-text");
    unitText.textContent = "/ 100점";

    gaugeSvg.appendChild(trackCircle);
    gaugeSvg.appendChild(fillCircle);
    gaugeSvg.appendChild(scoreText);
    gaugeSvg.appendChild(unitText);

    const badgeRow = el("div", { style: "display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;" }, [
      el("span", { className: `risk-badge ${level}` }, `위험 수준: ${level}`),
      el("span", { className: "sample-badge" }, `대상 국가: ${report.payload.resolvedCountry}`),
      report.isInsufficientInfo
        ? el("span", { className: "insufficient-badge" }, "⚠ 분석 정보 부족")
        : null
    ]);

    const barFill = el("div", {
      className: "score-bar-fill",
      style: `width: ${score}%; background: ${strokeColor};`
    });

    const scoreCard = el("section", { className: "score-hero-card" }, [
      el("div", { className: "gauge-wrap" }, [
        gaugeSvg,
        el("div", { style: "font-size:0.8rem; color:var(--slate-500); margin-top:4px;" }, `적용 기준: MEDIUM ≥ ${report.thresholdsSnapshot.medium} / HIGH ≥ ${report.thresholdsSnapshot.high}`)
      ]),
      el("div", null, [
        badgeRow,
        el("h2", { style: "margin:0 0 6px; font-size:1.35rem; color:var(--navy-900);" }, `종합 위험 신호 점수 ${score}점`),
        el("p", { style: "margin:0; font-size:0.93rem; color:var(--slate-600);" },
          `주요 가중치 위험 요소 6개 중 ${report.triggeredWeightedCount}건, 보조 위험 신호 4개 중 ${report.triggeredAuxCount}건이 탐지되었습니다. (분석 시각: ${report.analyzedAt})`),
        el("div", { className: "score-bar-track" }, [barFill]),
        el("div", { style: "display:flex; justify-content:space-between; font-size:0.78rem; color:var(--slate-500);" }, [
          el("span", null, `LOW (0~${report.thresholdsSnapshot.medium - 1})`),
          el("span", null, `MEDIUM (${report.thresholdsSnapshot.medium}~${report.thresholdsSnapshot.high - 1})`),
          el("span", null, `HIGH (${report.thresholdsSnapshot.high}~100)`)
        ]),
        el("div", { className: "score-disclaimer" },
          "※ 유의사항: 이 위험 점수는 실제 범죄 발생 확률이나 사기·인신매매 연루 여부를 확정적으로 판정하는 수치가 아니라, 입력된 채용 공고에서 발견된 위험 신호의 심각도와 개수를 초기 가중치 기준으로 수치화한 값입니다.")
      ])
    ]);
    container.appendChild(scoreCard);

    /* --- 2. 전체 분석 요약 --- */
    const summaryChildren = [
      el("div", { className: "card-header" }, [
        el("h3", { className: "card-title" }, [
          createSvgIcon([{ d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }, { d: "M14 2v6h6" }], 19, "#1d4ed8"),
          "전체 분석 요약"
        ])
      ]),
      el("p", { style: "margin:0 0 14px; font-size:0.96rem; color:var(--slate-800);" }, getSummaryText(report))
    ];

    if (report.isInsufficientInfo) {
      summaryChildren.push(
        el("div", { className: "notice-banner warning", style: "margin-bottom:14px;" }, [
          el("div", { className: "notice-banner-body" }, [
            el("h4", null, "분석 정보 부족 안내"),
            el("p", null, "입력된 공고 본문과 세부 조건이 충분하지 않아 일부 위험 요소를 정확히 판별하기 어렵습니다. 공고 전문(직무, 급여, 비자, 근무지, 계약 조건)을 추가로 입력해 다시 확인하세요.")
          ])
        ])
      );
    }

    if (report.payload.url.trim()) {
      summaryChildren.push(
        el("div", { className: "notice-banner info", style: "margin-bottom:14px;" }, [
          el("div", { className: "notice-banner-body" }, [
            el("h4", null, "입력된 URL 참고 안내"),
            el("p", null, `기록된 URL(${report.payload.url.trim()})은 외부 서버 연동이 없는 본 프로토타입에서 직접 수집·분석되지 않았으며, 함께 입력된 텍스트 및 세부 항목만을 근거로 분석했습니다.`)
          ])
        ])
      );
    }

    const countryRef = COUNTRY_REFERENCE_INFO[report.payload.country] || COUNTRY_REFERENCE_INFO["기타"];
    summaryChildren.push(
      el("div", { className: "notice-banner info", style: "margin-bottom:16px;" }, [
        el("div", { className: "notice-banner-body" }, [
          el("h4", null, `${report.payload.resolvedCountry} 관련 정적 참고 정보 (샘플 기준)`),
          el("p", null, countryRef)
        ])
      ]),
      el("div", null, [
        el("div", { style: "font-size:0.86rem; font-weight:700; color:var(--navy-900); margin-bottom:8px;" }, "공고 본문 위험 문구 하이라이트 (붉은색: 가중 위험 신호 / 주황색: 보조 위험 신호)"),
        buildHighlightedTextNode(report.payload.text, report.weightedResults, report.auxiliaryResults)
      ]),
      el("div", { className: "split-boxes" }, [
        el("div", { className: "fact-box" }, [
          el("h4", null, "공고에서 확인된 사실"),
          el("ul", null, report.confirmedFacts.map((f) => el("li", null, f)))
        ]),
        el("div", { className: "fact-box" }, [
          el("h4", null, "추가 검증이 필요한 사항"),
          el("ul", null, report.needVerification.map((v) => el("li", null, v)))
        ])
      ])
    );
    container.appendChild(el("section", { className: "card" }, summaryChildren));

    /* --- 3. 탐지된 위험 요소 (10개 항목 상태 한눈에 보기) --- */
    const renderMiniFactorCard = (item, isAux) => {
      const sevClass = !item.detected
        ? "not-detected"
        : item.severity === "높음"
          ? "detected-high"
          : item.severity === "보통"
            ? "detected-med"
            : "detected-ref";
      const pillLabel = item.detected ? item.severity : "미탐지";
      const icon = item.detected
        ? createSvgIcon([{ tag: "circle", cx: "12", cy: "12", r: "10" }, { d: "M12 8v4" }, { d: "M12 16h.01" }], 16, item.severity === "높음" ? "#dc2626" : "#ea580c")
        : createSvgIcon([{ d: "M20 6 9 17l-5-5" }], 16, "#64748b");

      return el("div", { className: `factor-mini-card ${sevClass}` }, [
        el("div", { style: "display:flex; gap:10px; align-items:flex-start;" }, [
          el("div", { style: "margin-top:2px; flex-shrink:0;" }, [icon]),
          el("div", null, [
            el("div", { style: "font-weight:700; font-size:0.9rem; color:var(--navy-900);" }, item.name),
            el("div", { style: "font-size:0.79rem; color:var(--slate-500); margin-top:2px;" },
              item.detected
                ? (isAux ? "보조 위험 신호 탐지됨 (초기 점수 미반영)" : `주요 위험 신호 탐지됨 (+${item.weight}점 반영)`)
                : "공고에서 관련 위험 문구 미탐지 (안전 보장 아님)")
          ])
        ]),
        el("span", { className: `severity-pill ${pillLabel}` }, pillLabel)
      ]);
    };

    const detectedSection = el("section", { className: "card" }, [
      el("div", { className: "card-header" }, [
        el("h3", { className: "card-title" }, "탐지된 위험 요소 (10대 점검 항목)"),
        el("span", { style: "font-size:0.82rem; color:var(--slate-500);" }, "주요 가중 항목 6개 + 보조 위험 신호 4개")
      ]),
      el("div", { style: "font-size:0.86rem; font-weight:700; color:var(--navy-900); margin-bottom:10px;" }, "① 주요 가중치 위험 요소 (총 100점 만점)"),
      el("div", { className: "factor-status-grid", style: "margin-bottom:18px;" },
        report.weightedResults.map((r) => renderMiniFactorCard(r, false))
      ),
      el("div", { style: "font-size:0.86rem; font-weight:700; color:var(--navy-900); margin-bottom:10px;" }, "② 보조 위험 신호 (별도 표시 · 초기 점수 0점 반영)"),
      el("div", { className: "factor-status-grid" },
        report.auxiliaryResults.map((r) => renderMiniFactorCard(r, true))
      )
    ]);
    container.appendChild(detectedSection);

    /* --- 4. 위험 요소별 근거 문구 --- */
    const allFactors = [
      ...report.weightedResults.map((r) => ({ ...r, categoryLabel: `주요 가중 항목 (${r.weight}점)` })),
      ...report.auxiliaryResults.map((r) => ({ ...r, categoryLabel: "보조 위험 신호 (0점)" }))
    ];

    const evidenceCards = allFactors.map((item) => {
      const pillLabel = item.detected ? item.severity : "미탐지";
      const quoteBoxes = item.detected
        ? item.hits.map((h) =>
            el("div", { className: "evidence-quote danger-quote" }, [
              el("strong", { style: "font-size:0.78rem; display:block; margin-bottom:3px;" }, `발견된 근거 문구 (${h.source}):`),
              `"${h.clause}"`,
              item.customSummary ? el("div", { style: "font-size:0.8rem; margin-top:4px; color:var(--slate-700);" }, `판단 근거: ${item.customSummary}`) : null
            ])
          )
        : [
            el("div", { className: "evidence-quote" },
              "입력된 공고에서 해당 위험 요소에 해당하는 문구가 발견되지 않았습니다. 다만 공고에 언급이 없다는 사실만으로 안전하다고 판단할 수 없으므로 실제 진행 과정에서 별도 확인이 필요합니다.")
          ];

      return el("article", {
        className: `evidence-card ${item.detected ? "is-triggered" : ""} ${item.detected && item.severity === "높음" ? "sev-high" : ""}`
      }, [
        el("div", { style: "display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;" }, [
          el("div", { style: "display:flex; align-items:center; gap:8px; flex-wrap:wrap;" }, [
            el("strong", { style: "font-size:0.98rem; color:var(--navy-900);" }, item.name),
            el("span", { style: "font-size:0.76rem; color:var(--slate-500); background:var(--slate-100); padding:2px 8px; border-radius:6px;" }, item.categoryLabel)
          ]),
          el("span", { className: `severity-pill ${pillLabel}` }, item.detected ? `위험도: ${item.severity}` : "위험 요소 미발견")
        ]),
        ...quoteBoxes,
        el("div", { className: "evidence-meta-grid" }, [
          el("div", { className: "evidence-subbox" }, [
            el("strong", null, "해당 요소가 위험한 이유"),
            el("span", null, item.whyDangerous)
          ]),
          el("div", { className: "evidence-subbox" }, [
            el("strong", null, "사용자가 추가로 확인해야 할 사항"),
            el("span", null, item.verifyAction)
          ])
        ])
      ]);
    });

    container.appendChild(el("section", { className: "card" }, [
      el("div", { className: "card-header" }, [
        el("h3", { className: "card-title" }, "위험 요소별 근거 문구 및 상세 분석"),
        el("span", { style: "font-size:0.82rem; color:var(--slate-500);" }, "탐지 근거 · 위험 사유 · 추가 확인 사항")
      ]),
      ...evidenceCards
    ]));

    /* --- 5. 위험 점수 산정 내역 --- */
    const scoreRows = report.weightedResults.map((item) =>
      el("tr", null, [
        el("td", null, item.name),
        el("td", null, item.detected
          ? el("span", { className: `severity-pill ${item.severity}` }, "탐지 (1회 반영)")
          : el("span", { className: "severity-pill 미탐지" }, "미탐지")),
        el("td", { className: "num" }, `${item.weight}점`),
        el("td", { className: "num", style: item.detected ? "color: var(--risk-high);" : "color: var(--slate-400);" },
          item.detected ? `+${item.weight}점` : "0점")
      ])
    );

    const totalRow = el("tr", { className: "total-row" }, [
      el("td", null, "종합 위험 신호 점수 (중복 탐지 가중 없이 항목당 1회 반영)"),
      el("td", null, `위험 수준: ${report.level}`),
      el("td", { className: "num" }, "100점"),
      el("td", { className: "num" }, `${report.totalScore}점`)
    ]);

    const auxRows = report.auxiliaryResults.map((item) =>
      el("tr", null, [
        el("td", null, item.name),
        el("td", null, item.detected
          ? el("span", { className: `severity-pill ${item.severity}` }, "보조 신호 탐지")
          : el("span", { className: "severity-pill 미탐지" }, "미탐지")),
        el("td", { className: "num" }, "별도 표시 (0점)")
      ])
    );

    container.appendChild(el("section", { className: "card" }, [
      el("div", { className: "card-header" }, [
        el("h3", { className: "card-title" }, "위험 점수 산정 내역"),
        el("span", { style: "font-size:0.82rem; color:var(--slate-500);" }, "초기 프로토타입 가중치 설계 기준")
      ]),
      el("div", { className: "table-wrap" }, [
        el("table", { className: "score-table" }, [
          el("thead", null, [
            el("tr", null, [
              el("th", null, "주요 위험 요소"),
              el("th", null, "탐지 상태"),
              el("th", { className: "num" }, "배점"),
              el("th", { className: "num" }, "반영 점수")
            ])
          ]),
          el("tbody", null, [...scoreRows, totalRow])
        ])
      ]),
      el("div", { style: "margin-top:18px; font-size:0.86rem; font-weight:700; color:var(--navy-900); margin-bottom:8px;" }, "보조 위험 신호 내역 (초기 점수에 합산하지 않음)"),
      el("div", { className: "table-wrap" }, [
        el("table", { className: "score-table" }, [
          el("thead", null, [
            el("tr", null, [
              el("th", null, "보조 위험 요소"),
              el("th", null, "탐지 상태"),
              el("th", { className: "num" }, "점수 반영")
            ])
          ]),
          el("tbody", null, auxRows)
        ])
      ])
    ]));

    /* --- 6. 추가 검증 체크리스트 --- */
    const checklistItems = buildChecklistItems(report);
    const progressLabel = el("span", { style: "font-size:0.86rem; font-weight:700; color:var(--navy-900); white-space:nowrap;" }, `0 / ${checklistItems.length} 확인 완료`);
    const progressBarFill = el("div", { className: "score-bar-fill", style: "width:0%; background: var(--safe-green);" });

    const updateChecklistProgress = () => {
      const checkedCount = checklistWrap.querySelectorAll('input[type="checkbox"]:checked').length;
      progressLabel.textContent = `${checkedCount} / ${checklistItems.length} 확인 완료`;
      progressBarFill.style.width = `${Math.round((checkedCount / checklistItems.length) * 100)}%`;
    };

    const checklistWrap = el("div", null, checklistItems.map((chk) => {
      const checkbox = el("input", { type: "checkbox", id: chk.id });
      const labelNode = el("label", { className: "checklist-item", htmlFor: chk.id }, [
        checkbox,
        el("div", { style: "flex:1;" }, [
          el("div", { style: "display:flex; align-items:center; gap:8px; flex-wrap:wrap;" }, [
            el("span", { className: "checklist-item-title" }, chk.title),
            el("span", {
              className: `severity-pill ${chk.priority === "긴급 확인" ? "높음" : chk.priority === "우선 확인" ? "보통" : "미탐지"}`
            }, chk.priority)
          ]),
          el("div", { className: "checklist-item-desc" }, chk.desc)
        ])
      ]);
      checkbox.addEventListener("change", () => {
        labelNode.classList.toggle("checked", checkbox.checked);
        updateChecklistProgress();
      });
      return labelNode;
    }));

    container.appendChild(el("section", { className: "card" }, [
      el("div", { className: "card-header" }, [
        el("h3", { className: "card-title" }, "추가 검증 체크리스트"),
        el("span", { style: "font-size:0.82rem; color:var(--slate-500);" }, "출국 전 직접 항목을 체크하며 확인하세요")
      ]),
      el("div", { className: "checklist-progress" }, [
        el("div", { className: "score-bar-track", style: "margin:0; flex:1;" }, [progressBarFill]),
        progressLabel
      ]),
      checklistWrap
    ]));

    /* --- 7. 최종 행동 가이드 --- */
    let guidanceTitle = "";
    let guidanceItems = [];
    if (level === "HIGH") {
      guidanceTitle = "HIGH 등급 행동 가이드 — 지원 및 출국 즉시 보류 권고";
      guidanceItems = [
        "추가적인 공식 검증이 완료되기 전에는 해당 채용 지원, 입국 수속 및 출국 일정을 즉시 보류하세요.",
        "어떠한 경우에도 여권 원본, 신분증 사본, 보증금·수속비 등의 금전을 전달하거나 송금하지 마세요.",
        "대한무역투자진흥공사(KOTRA), 외교부 해외안전여행, 주재국 대한민국 공관 등 공식 기관 안내를 통해 기업 실체와 합법적 취업비자 요건을 확인하세요.",
        "이미 여권이나 금전을 요구받았거나 위협을 느끼는 경우 즉시 대화를 중단하고 경찰청(112) 또는 외교부 영사콜센터(+82-2-3210-0404)에 도움을 요청하세요."
      ];
    } else if (level === "MEDIUM") {
      guidanceTitle = "MEDIUM 등급 행동 가이드 — 미확인 채용 조건 집중 검증";
      guidanceItems = [
        "현재 공고에서 확인되지 않았거나 불명확한 채용 조건을 회사 측에 공식 문서로 추가 요청해 검증하세요.",
        "출국 전 반드시 서면 근로계약서, 정식 취업비자(워크퍼밋) 발급 절차, 실제 사무실 도로명 주소, 법인 등록 정보를 모두 교차 확인하세요.",
        "검증이 완료되기 전까지 항공권 구매, 개인 계좌 송금, 여권 제출 등의 선행 조치는 진행하지 마세요."
      ];
    } else {
      guidanceTitle = "LOW 등급 행동 가이드 — 기본 예방 원칙 준수 및 추가 검증";
      guidanceItems = [
        "현재 입력된 정보에서는 주요 위험 신호가 적게 발견되었습니다.",
        "그러나 위험 신호가 적게 탐지되었다는 사실이 해당 채용 공고의 안전성을 보장하는 것은 아니며, 공고에 누락된 조건이나 면접 단계에서 새로운 위험 요구가 등장할 수 있습니다.",
        "출국 전 법인 등록 여부, 정식 취업비자, 서면 근로계약서, 실제 근무지 주소를 반드시 직접 추가 검증하세요."
      ];
    }

    container.appendChild(el("section", { className: `guidance-card ${level}` }, [
      el("div", { style: "display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:6px;" }, [
        el("span", { className: `risk-badge ${level}` }, `${level} 가이드`),
        el("h3", { style: "margin:0; font-size:1.15rem; color:var(--navy-900);" }, guidanceTitle)
      ]),
      el("ul", { className: "guidance-list" }, guidanceItems.map((g) => el("li", null, g)))
    ]));

    /* --- 8. 다시 분석하기 버튼 --- */
    const editAgainBtn = el("button", {
      type: "button",
      className: "btn btn-primary btn-lg",
      onClick: () => {
        scrollToSection("analyzerSection");
        document.getElementById("postingTextInput").focus();
      }
    }, "다시 분석하기 (입력 수정)");

    const freshResetBtn = el("button", {
      type: "button",
      className: "btn btn-secondary btn-lg",
      onClick: () => {
        resetAllInputs();
        scrollToSection("analyzerSection");
      }
    }, "새 공고 입력하기");

    container.appendChild(el("div", { style: "display:flex; justify-content:center; gap:12px; flex-wrap:wrap; padding-top:8px;" }, [
      editAgainBtn,
      freshResetBtn
    ]));

    // 결과 영역 표시 및 스크롤
    const resultsSection = document.getElementById("resultsSection");
    resultsSection.classList.add("visible");
    document.getElementById("navResultBtn").disabled = false;
  }

  /* =========================================================================
   * 6. UI 상태 관리, 검증, 이벤트 바인딩
   * ========================================================================= */
  let currentInputMode = "text";

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function setInputMode(mode) {
    currentInputMode = mode;
    const textTab = document.getElementById("modeTextTab");
    const urlTab = document.getElementById("modeUrlTab");
    const urlPanel = document.getElementById("urlInputPanel");

    if (mode === "url") {
      urlTab.classList.add("active");
      urlTab.setAttribute("aria-selected", "true");
      textTab.classList.remove("active");
      textTab.setAttribute("aria-selected", "false");
      urlPanel.style.display = "block";
    } else {
      textTab.classList.add("active");
      textTab.setAttribute("aria-selected", "true");
      urlTab.classList.remove("active");
      urlTab.setAttribute("aria-selected", "false");
      urlPanel.style.display = "none";
    }
  }

  function clearValidationState() {
    const alertBox = document.getElementById("validationAlert");
    alertBox.classList.remove("visible");
    document.getElementById("validationList").innerHTML = "";
    for (const node of document.querySelectorAll(".is-invalid")) {
      node.classList.remove("is-invalid");
    }
  }

  function collectFormInputs() {
    return {
      mode: currentInputMode,
      url: document.getElementById("postingUrlInput").value,
      country: document.getElementById("countrySelect").value,
      customCountry: document.getElementById("customCountryInput").value,
      company: document.getElementById("companyInput").value,
      role: document.getElementById("roleInput").value,
      salary: document.getElementById("salaryInput").value,
      workplace: document.getElementById("workplaceInput").value,
      visa: document.getElementById("visaInput").value,
      terms: document.getElementById("termsInput").value,
      text: document.getElementById("postingTextInput").value
    };
  }

  function validateInputs(raw) {
    const errors = [];
    const invalidIds = [];

    if (!raw.country) {
      errors.push("근무 예정 국가를 선택해 주세요.");
      invalidIds.push("countrySelect");
    }

    const hasStructuredContent = [raw.company, raw.role, raw.salary, raw.workplace, raw.visa, raw.terms]
      .some((v) => v.trim().length > 0);
    const hasPostingText = raw.text.trim().length > 0;

    if (raw.mode === "url") {
      if (!raw.url.trim()) {
        errors.push("URL 입력 방식에서는 채용 공고 URL을 입력해 주세요.");
        invalidIds.push("postingUrlInput");
      }
      if (!hasPostingText && !hasStructuredContent) {
        errors.push("단독 실행 환경에서는 URL 페이지를 직접 불러올 수 없습니다. 공고 본문 텍스트 또는 세부 조건을 함께 입력해 주세요.");
        invalidIds.push("postingTextInput");
      }
    } else if (!hasPostingText && !hasStructuredContent) {
      errors.push("채용 공고 본문 텍스트 또는 세부 채용 조건(회사명, 직무, 급여, 근무지, 비자 등)을 입력해 주세요.");
      invalidIds.push("postingTextInput");
    }

    return { errors, invalidIds };
  }

  function loadExampleData() {
    clearValidationState();
    setInputMode("text");
    const countrySelect = document.getElementById("countrySelect");
    countrySelect.value = EXAMPLE_POSTING.country;
    document.getElementById("customCountryGroup").style.display = "none";
    document.getElementById("postingUrlInput").value = "";
    document.getElementById("companyInput").value = EXAMPLE_POSTING.company;
    document.getElementById("roleInput").value = EXAMPLE_POSTING.role;
    document.getElementById("salaryInput").value = EXAMPLE_POSTING.salary;
    document.getElementById("workplaceInput").value = EXAMPLE_POSTING.workplace;
    document.getElementById("visaInput").value = EXAMPLE_POSTING.visa;
    document.getElementById("termsInput").value = EXAMPLE_POSTING.terms;
    document.getElementById("postingTextInput").value = EXAMPLE_POSTING.text;
  }

  function resetAllInputs() {
    clearValidationState();
    setInputMode("text");
    document.getElementById("analysisForm").reset();
    document.getElementById("customCountryGroup").style.display = "none";
    document.getElementById("resultsSection").classList.remove("visible");
    document.getElementById("resultsContainer").innerHTML = "";
    document.getElementById("navResultBtn").disabled = true;
    lastReport = null;
    syncThresholdUI(RISK_THRESHOLDS_DEFAULT.medium, RISK_THRESHOLDS_DEFAULT.high, false);
  }

  function syncThresholdUI(medVal, highVal, rerunIfReportExists = true) {
    let med = Number(medVal);
    let high = Number(highVal);
    if (med >= high) {
      high = Math.min(95, med + 10);
    }
    riskThresholds.medium = med;
    riskThresholds.high = high;

    document.getElementById("medThresholdSlider").value = String(med);
    document.getElementById("highThresholdSlider").value = String(high);
    document.getElementById("medThresholdLabel").textContent = `${med}점 이상`;
    document.getElementById("highThresholdLabel").textContent = `${high}점 이상`;
    document.getElementById("thresholdLegendText").textContent =
      `현재 분류 기준: LOW (0~${med - 1}점) · MEDIUM (${med}~${high - 1}점) · HIGH (${high}~100점)`;

    if (rerunIfReportExists && lastReport) {
      const updatedReport = analyzePosting(lastReport.payload);
      renderResults(updatedReport);
    }
  }

  // Wire events
  document.getElementById("brandHomeBtn").addEventListener("click", () => scrollToSection("overviewSection"));
  document.getElementById("brandHomeBtn").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      scrollToSection("overviewSection");
    }
  });

  document.querySelectorAll("[data-scroll-target]").forEach((btn) => {
    btn.addEventListener("click", () => scrollToSection(btn.dataset.scrollTarget));
  });

  document.getElementById("navResultBtn").addEventListener("click", () => {
    if (lastReport) scrollToSection("resultsSection");
  });

  document.getElementById("heroStartBtn").addEventListener("click", () => {
    scrollToSection("analyzerSection");
    document.getElementById("countrySelect").focus();
  });

  document.getElementById("heroExampleBtn").addEventListener("click", () => {
    loadExampleData();
    scrollToSection("analyzerSection");
  });

  document.getElementById("loadExampleBtn").addEventListener("click", loadExampleData);
  document.getElementById("loadExampleInlineBtn").addEventListener("click", loadExampleData);
  document.getElementById("resetFormBtn").addEventListener("click", resetAllInputs);

  document.getElementById("modeTextTab").addEventListener("click", () => setInputMode("text"));
  document.getElementById("modeUrlTab").addEventListener("click", () => setInputMode("url"));

  document.getElementById("countrySelect").addEventListener("change", (e) => {
    document.getElementById("customCountryGroup").style.display = e.target.value === "기타" ? "flex" : "none";
  });

  document.getElementById("medThresholdSlider").addEventListener("input", (e) => {
    const med = Number(e.target.value);
    const currentHigh = Number(document.getElementById("highThresholdSlider").value);
    const adjustedHigh = currentHigh <= med ? Math.min(90, med + 5) : currentHigh;
    syncThresholdUI(med, adjustedHigh, true);
  });

  document.getElementById("highThresholdSlider").addEventListener("input", (e) => {
    const high = Number(e.target.value);
    const currentMed = Number(document.getElementById("medThresholdSlider").value);
    const adjustedMed = currentMed >= high ? Math.max(10, high - 5) : currentMed;
    syncThresholdUI(adjustedMed, high, true);
  });

  document.getElementById("resetThresholdsBtn").addEventListener("click", () => {
    syncThresholdUI(RISK_THRESHOLDS_DEFAULT.medium, RISK_THRESHOLDS_DEFAULT.high, true);
  });

  document.getElementById("analysisForm").addEventListener("submit", (e) => {
    e.preventDefault();
    clearValidationState();
    const raw = collectFormInputs();
    const { errors, invalidIds } = validateInputs(raw);

    if (errors.length > 0) {
      const list = document.getElementById("validationList");
      for (const msg of errors) {
        list.appendChild(el("li", null, msg));
      }
      for (const id of invalidIds) {
        const field = document.getElementById(id);
        if (field) field.classList.add("is-invalid");
      }
      const alertBox = document.getElementById("validationAlert");
      alertBox.classList.add("visible");
      alertBox.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const submitBtn = document.getElementById("analyzeSubmitBtn");
    const submitLabel = document.getElementById("analyzeSubmitLabel");
    submitBtn.disabled = true;
    submitLabel.textContent = "위험 신호 분석 중...";

    window.setTimeout(() => {
      const report = analyzePosting(raw);
      renderResults(report);
      submitBtn.disabled = false;
      submitLabel.textContent = "분석하기";
      scrollToSection("resultsSection");
    }, 160);
  });
})();
