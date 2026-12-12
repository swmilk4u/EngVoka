(() => {
  const [office, travel, commerce, people] = window.RALLY_PACKS.map(pack => pack.words);
  const additional = [
    { en: 'schedule', ko: '일정', pos: '명사', example: 'Please check the updated [schedule].', translation: '변경된 일정을 확인해 주세요.' },
    { en: 'proposal', ko: '제안서', pos: '명사', example: 'We need to send the [proposal] by Friday.', translation: '금요일까지 제안서를 보내야 합니다.' },
    { en: 'request', ko: '요청', pos: '명사', example: 'We received your [request] this morning.', translation: '오늘 아침에 요청을 받았습니다.' },
    { en: 'document', ko: '문서', pos: '명사', example: 'Please sign the [document] on the last page.', translation: '문서의 마지막 페이지에 서명해 주세요.' },
  ];

  const curriculum = [
    ['토익 필수 단어', 'TOEIC Essentials', '✦', 'sage', [
      ['사무실 첫걸음', [...office.slice(0, 8), ...additional.slice(0, 2)]],
      ['회의와 문서', [...office.slice(8, 18)]],
      ['공항과 숙소', travel.slice(0, 10)],
      ['교통과 행사', travel.slice(10, 20)],
      ['구매와 환불', commerce.slice(0, 10)],
      ['배송과 결제', commerce.slice(10, 20)],
      ['채용과 지원', people.slice(0, 10)],
      ['일과 복지', people.slice(10, 20)],
      ['사무실 표현 더하기', [...office.slice(18), ...travel.slice(20)]],
      ['업무 표현 더하기', [...commerce.slice(20), ...people.slice(20), ...additional.slice(2)]],
    ]],
    ['사무실과 프로젝트', 'Office & Projects', '▤', 'lilac', `
업무의 시작 | task=업무, 과제 / duty=의무, 직무 / project=프로젝트 / team=팀 / objective=목표 / goal=목표, 목적 / plan=계획 / progress=진행 상황 / milestone=주요 이정표 / outcome=결과
팀과 직책 | staff=직원, 구성원 / executive=임원 / manager=관리자 / assistant=보조 직원 / director=이사, 책임자 / chairperson=의장 / coordinator=조정 담당자 / representative=대표자 / consultant=자문가 / administrator=관리 책임자
회의 준비 | brief=간략히 알리다 / outline=개요 / recap=요약 / handout=유인물 / presentation=발표 / discussion=토론 / feedback=의견, 피드백 / suggestion=제안 / point out=지적하다 / bring up=화제로 꺼내다
회의 진행 | convene=소집하다 / preside=주재하다 / conclude=마치다, 결론짓다 / vote=투표하다 / objection=반대, 이의 / consensus=합의 / agreement=합의, 계약 / decide=결정하다 / recommend=추천하다, 권하다 / reconsider=재고하다
메일 읽기 | attachment=첨부 파일 / recipient=수신자 / sender=발신자 / subject line=메일 제목 / correspondence=서신, 연락 / forward=전달하다 / reply=답장하다 / address=문제를 다루다 / acknowledge=수신을 확인하다, 인정하다 / follow up=후속 조치를 하다
서류 정리 | draft=초안 / file=서류를 보관하다 / record=기록 / archive=기록 보관소 / duplicate=복제하다 / copy=사본 / original=원본 / signature=서명 / confidential=기밀의 / authorize=승인하다, 권한을 주다
일정 맞추기 | appointment=약속, 예약 / reschedule=일정을 변경하다 / upcoming=다가오는 / availability=이용 가능 여부 / overlap=겹치다 / conflict=충돌, 일정 중복 / extend=연장하다 / adjust=조정하다 / finalize=확정하다 / on schedule=일정대로
계획과 실행 | delegate=위임하다 / outline a plan=계획의 개요를 설명하다 / coordinate=조율하다 / monitor=감시하다, 추적하다 / deliverable=납품물, 산출물 / phase=단계 / launch=시작하다, 출시하다 / execute=실행하다 / oversee=감독하다 / complete=완료하다
의사 결정 | approve of=찬성하다 / reject=거절하다 / adopt=채택하다 / propose=제안하다 / consider=고려하다 / practical=실용적인 / feasible=실현 가능한 / alternative=대안 / option=선택지 / revise a draft=초안을 수정하다
마감과 보고 | outstanding=미처리된, 미결의 / pending=계류 중인 / urgent=긴급한 / priority=우선순위 / status=상태, 진행 상황 / accomplish=달성하다 / result=결과 / summary=요약 / report=보고서 / meet a deadline=마감일을 지키다
`],
    ['거래와 공급망', 'Trade & Logistics', '▣', 'peach', `
주문하기 | order=주문 / place an order=주문하다 / reorder=재주문하다 / line item=명세 항목 / item number=품목 번호 / catalog=상품 목록 / merchandise=상품 / product line=제품군 / model=모델, 기종 / specification=사양
공급업체 | vendor=판매업체 / wholesaler=도매업체 / distributor=유통업체 / manufacturer=제조업체 / retailer=소매업체 / contractor=계약업체 / subcontractor=하청업체 / source=공급처를 찾다 / outsource=외주를 주다 / procurement=조달
견적과 협상 | quote=견적 / bid=입찰하다 / tender=입찰 제안 / negotiate=협상하다 / terms=조건 / contract=계약 / clause=조항 / binding=구속력 있는 / renew=갱신하다 / terminate=종료하다
재고 관리 | stock=재고 / stockroom=재고 보관실 / in stock=재고가 있는 / out of stock=품절된 / back order=재입고 후 배송되는 주문 / replenish=보충하다 / shortage=부족 / surplus=잉여분 / units=단위, 개수 / allocate=배정하다, 할당하다
포장하기 | parcel=소포 / package=포장하다 / carton=판지 상자 / crate=나무 상자 / container=용기, 화물 용기 / label=라벨을 붙이다 / seal=밀봉하다 / cushion=충격 완화재 / wrap=싸다, 포장하다 / contents=내용물
운송과 수령 | courier=택배 기사, 배송업체 / carrier=운송업체 / freight=화물, 화물 운송 / cargo=화물 / transportation=운송 / transit=운송, 이동 / deliver=배달하다 / pickup=수거, 픽업 / destination address=도착지 주소 / collect=수거하다
배송 옵션 | overnight=하룻밤 사이에 / express=특급의 / standard=표준의 / domestic=국내의 / international=국제적인 / shipping fee=배송료 / estimated delivery=예상 배송일 / shipping label=배송 라벨 / delivery window=배송 예정 시간대 / tracking number=운송장 번호
통관과 서류 | customs=세관 / clearance=통관, 허가 / customs duty=관세 / import=수입하다 / export=수출하다 / declaration=신고서 / consignee=수하인 / consignment=위탁 화물 / inspect=검사하다 / release=반출을 허용하다
상품 문제 | damaged=손상된 / missing=누락된 / incorrect=잘못된 / defective item=불량품 / expired=기한이 지난 / recall=제품을 회수하다 / faulty=결함이 있는 / contamination=오염 / deterioration=품질 저하 / damage claim=파손 보상 청구
반품과 정산 | return policy=반품 정책 / restocking fee=반품 재입고 수수료 / refund policy=환불 정책 / reimbursement=비용 상환 / store credit=매장 적립금 / proof of purchase=구매 증빙 / transaction=거래 / settlement=정산, 합의 / replacement=교체품 / cancel an order=주문을 취소하다
`],
    ['채용과 직장 생활', 'Careers & Workplace', '♟', 'blue', `
채용 공고 | job posting=채용 공고 / opening=채용 가능한 자리 / full-time=정규 근무의 / part-time=시간제로 근무하는 / permanent=상시의, 정규의 / internship=인턴 과정 / remote=원격의 / hybrid=원격과 출근을 병행하는 / job description=직무 기술서 / application=지원서
지원과 이력서 | apply for=지원하다 / resume=이력서 / curriculum vitae=이력서, 경력 기술서 / cover letter=자기소개서 / reference=추천인, 추천서 / education=학력, 교육 / experience=경력, 경험 / portfolio=작업 실적 모음 / credential=자격 증명 / background check=신원 조회
직무 역량 | interpersonal=대인 관계의 / collaborative=협업하는 / dependable=신뢰할 수 있는 / detail-oriented=꼼꼼한 / bilingual=두 언어를 사용하는 / fluency=유창함 / aptitude=적성 / skill set=보유 기술 / leadership=리더십 / capable=능력 있는
면접과 선발 | interview=면접 / interviewer=면접관 / shortlist=최종 후보 명단 / screen=심사하다 / assessment=평가 / selection=선발 / preference=선호, 우대 / suitable=적합한 / offer letter=채용 제안서 / hire=고용하다
입사와 교육 | onboard=신입 직원의 적응을 돕다 / trainee=연수생 / mentor=멘토 / coaching=지도, 코칭 / training=교육, 훈련 / enroll=등록하다 / enroll in=등록하다, 수강하다 / workshop=실습형 교육 / seminar=세미나 / certify=자격을 인증하다
급여와 보상 | salary=급여 / wage=임금 / payroll=급여 명부, 급여 처리 / overtime=초과근무 / commission=수수료, 판매 성과급 / bonus=상여금 / incentive=장려금 / allowance=수당, 지원금 / pension=연금 / deduction=공제
근무 조건 | work shift=근무 교대조 / flexible=유연한 / probation=수습 기간 / attendance=출근, 출석 / absence=결근, 부재 / leave=휴가 / vacation=휴가 / sick leave=병가 / annual leave=연차 휴가 / time off=쉬는 시간, 휴가
협업하기 | cooperate=협력하다 / collaborate=공동으로 작업하다 / contribute=기여하다 / assist=돕다 / support=지원하다 / resolve=해결하다 / facilitate=촉진하다, 진행을 돕다 / mediate=중재하다 / accountability=책임성 / mutual=상호의
평가와 이동 | appraisal=인사 평가 / merit=공로, 장점 / achievement=성과, 업적 / productivity=생산성 / advance=발전하다, 나아가다 / relocate=근무지를 옮기다 / relocation=이전 / promotion criteria=승진 기준 / commend=칭찬하다 / professional development=직무 역량 개발
퇴직과 규정 | retire=은퇴하다 / retirement=은퇴, 퇴직 / resignation=사직 / notice period=퇴직 사전 통보 기간 / layoff=정리 해고 / dismiss=해고하다 / turnover=이직률 / workplace policy=직장 내 규정 / misconduct=부적절한 행위 / disciplinary=징계의
`],
    ['재무와 계약', 'Finance & Contracts', '◈', 'gold', `
회계 기초 | budget=예산 / account=계좌, 계정 / balance=잔액 / statement=명세서 / ledger=장부 / accounting=회계 / bookkeeping=장부 기록 / audit=감사 / accountant=회계 담당자 / fiscal year=회계 연도
수익과 손실 | revenue=매출, 수입 / profit=이익 / loss=손실 / gross=총액의 / net=순액의 / income=소득, 수입 / earnings=수익 / margin=이익률, 차이 / profitable=수익성이 있는 / break even=손익분기점에 도달하다
비용 계산 | expense=지출, 비용 / expenditure=지출액 / overhead=간접비 / operating cost=운영 비용 / maintenance cost=유지 비용 / fixed cost=고정비 / variable cost=변동비 / cost-effective=비용 효율적인 / cost-cutting=비용 절감 / underspend=예산보다 적게 쓰다
요금 읽기 | fee=수수료 / rate=요율 / premium=보험료, 할증료 / surcharge=추가 요금 / service charge=서비스 요금 / tax=세금 / taxable=과세 대상의 / exempt=면제되는 / waiver=면제, 권리 포기 / penalty=벌금, 위약금
은행 업무 | deposit=예금, 계약금 / withdrawal=인출 / wire transfer=전신 송금 / interest=이자 / credit=신용, 여신 / debit=인출, 차변 기입 / checking account=당좌예금 계좌 / savings account=저축예금 계좌 / bank branch=은행 지점 / banking hours=은행 영업시간
대출과 투자 | loan=대출 / mortgage=담보대출 / installment=할부금, 분할 납부금 / debt=부채 / lender=대출기관 / borrower=차입자 / invest=투자하다 / investor=투자자 / dividend=배당금 / shareholder=주주
결제 상태 | payable=지급해야 할 / receivable=받을 수 있는 / overdue=기한이 지난 / unpaid=미납된 / paid in full=완납된 / billing cycle=청구 주기 / due date=납부 기한 / billing address=청구지 주소 / prepayment=선불 / down payment=계약금, 초기 납입금
보험 | insurance=보험 / policyholder=보험 계약자 / insurer=보험 회사 / coverage=보장 범위 / claim=보험금 청구 / deductible=자기 부담금 / liability=법적 책임 / compensate=보상하다 / protection=보호, 보장 / beneficiary=수혜자, 보험금 수익자
계약 조건 | obligation=의무 / provision=조항, 규정 / execute a contract=계약을 체결하다 / enforce=집행하다 / breach=위반 / dispute=분쟁 / arbitration=중재 / consent=동의 / party=계약 당사자 / validity=유효성
실적과 전망 | forecast=예측 / projection=추정치, 전망 / growth=성장 / decline=감소하다 / fluctuate=변동하다 / trend=추세 / stabilize=안정되다 / deficit=적자 / liquidity=유동성 / asset=자산
`],
    ['출장과 행사', 'Business Travel & Events', '✈', 'lilac', `
출장 준비 | business trip=출장 / traveler=여행객 / travel agency=여행사 / travel agent=여행사 직원 / passport=여권 / visa=비자 / identity document=신분 증명서 / confirmation number=예약 확인 번호 / e-ticket=전자 항공권 / advance booking=사전 예약
공항 안내 | airline=항공사 / terminal=터미널 / gate=탑승구 / check-in counter=탑승 수속 창구 / baggage allowance=허용 수하물 / boarding pass=탑승권 / carry-on=기내 반입 수하물 / security screening=보안 검색 / customs officer=세관 직원 / lost property=분실물
항공과 이동 | flight=항공편 / connecting flight=연결 항공편 / layover=경유 대기 / nonstop=논스톱의, 직항의 / round trip=왕복 여행 / one-way=편도의 / economy class=일반석 / aisle seat=통로 쪽 좌석 / window seat=창가 좌석 / boarding time=탑승 시간
대중교통 | platform=승강장 / line=노선 / timetable=시간표 / express train=급행 열차 / subway=지하철 / railway=철도 / transit pass=교통 이용권 / ticket machine=발권기 / carpool=차를 함께 타고 가다 / ride share=차량 공유
자동차 이용 | rental car=렌터카 / rental agreement=임대 계약서 / mileage=주행 거리 / traffic=교통량 / congestion=교통 혼잡 / detour=우회로 / intersection=교차로 / parking lot=주차장 / toll=통행료 / highway=고속도로
호텔 도착 | check in=체크인하다 / check out=체크아웃하다 / lobby=로비 / front desk=프런트 데스크 / concierge=호텔 안내 직원 / guest=투숙객, 손님 / suite=스위트룸 / vacancy sign=빈방 안내 표지 / room rate=객실 요금 / occupancy=객실 이용률
편의시설 | amenities=편의시설 / housekeeping=객실 관리 / room service=룸서비스 / laundry=세탁 서비스, 세탁물 / minibar=객실 미니바 / fitness center=체력 단련실 / complimentary breakfast=무료 조식 / elevator=엘리베이터 / accessible=이용하기 쉬운, 접근 가능한 / handicap-accessible=장애인이 이용할 수 있는
행사 등록 | convention=대형 회의, 박람회 / exhibition=전시회 / trade show=무역 박람회 / registration=등록 / badge=출입증, 배지 / attendee=참석자 / organizer=주최자 / admission=입장, 입장료 / capacity=수용 인원 / registration desk=등록 데스크
행사 진행 | keynote=기조연설 / speaker=연사 / moderator=사회자, 진행자 / panel=토론위원단 / breakout session=분과 세션 / demonstration=시연 / reception=환영 행사, 접수처 / banquet=연회 / networking=인맥 교류 / closing remarks=폐회사
관광과 안내 | sightseeing=관광 / guided tour=가이드 투어 / attraction=명소 / landmark=랜드마크 / admission ticket=입장권 / brochure=안내 책자 / map=지도 / directions=가는 길 안내 / local cuisine=현지 음식 / souvenir=기념품
`],
    ['고객 응대와 매장', 'Service & Retail', '☏', 'peach', `
고객 응대 | customer=고객 / client=의뢰인, 고객 / patron=단골손님, 후원자 / assistance=도움 / service desk=고객 서비스 창구 / customer care=고객 지원 / helpline=상담 전화 / contact information=연락처 / respond=응답하다 / handle=처리하다
전화 문의 | call back=다시 전화하다 / hold the line=전화를 끊지 않고 기다리다 / voicemail=음성사서함 / extension=내선 번호 / call center=콜센터 / operator=전화 교환원 / disconnect=연결을 끊다 / toll-free=수신자 부담의 / reachable=연락이 닿는 / line busy=통화 중
불편 해결 | complaint=불만, 민원 / complain=불만을 제기하다 / apologize=사과하다 / inconvenience=불편 / concern=우려 사항 / escalate=상급 담당자에게 넘기다 / corrective action=시정 조치 / resolution=해결 / promptly=신속하게 / dissatisfied=불만족스러운
매장 시설 | showroom=전시장 / aisle=통로 / counter=계산대, 창구 / cashier=계산원 / display=진열대, 전시 / shelf=선반 / fitting room=탈의실 / checkout=계산대, 결제 절차 / store hours=매장 영업시간 / entrance=입구
할인과 혜택 | coupon=할인권 / redeem=쿠폰이나 포인트를 사용하다 / bargain=싼 상품, 특가품 / markdown=가격 인하 / special offer=특별 할인 / limited time=한정 기간 / voucher=교환권, 상품권 / gift card=기프트 카드 / loyalty program=단골 고객 보상 제도 / reward points=적립 포인트
식당 예약 | reservation list=예약 명단 / table for two=두 사람 자리 / host=손님 안내 담당자 / server=서빙 직원 / waiter=웨이터 / menu=메뉴 / dish=요리 / appetizer=전채 요리 / main course=주요리 / beverage=음료
음식 주문 | ingredient=재료 / allergen=알레르기 유발 물질 / vegetarian=채식주의자, 채식의 / gluten-free=글루텐이 없는 / dairy=유제품 / serving=1인분 / portion=음식 분량 / takeout=포장 음식 / catering=출장 음식 서비스 / gratuity=팁
서비스 접수 | appointment confirmation=예약 확인 / drop off=맡기다, 내려 주다 / walk-in=예약 없이 방문하는 / cancellation fee=취소 수수료 / no-show=예약 후 나타나지 않음 / waitlist=대기 명단 / service request=서비스 요청 / work order=작업 지시서 / coverage area=서비스 제공 지역 / availability check=이용 가능 여부 확인
제품 설명 | feature=기능, 특징 / function=기능 / durable=내구성이 좋은 / portable=휴대용의 / compact=소형의 / refill=리필, 보충하다 / sample=견본 / trial=체험, 시험 / installation=설치 / usage=사용, 사용량
고객 의견 | satisfaction=만족 / survey=설문조사 / rating=평점 / testimonial=추천 후기 / review=후기, 검토 / comment=의견 / response rate=응답률 / repeat customer=재방문 고객 / improve=개선하다 / follow-up call=후속 전화
`],
    ['마케팅과 영업', 'Marketing & Sales', '⚑', 'blue', `
마케팅 기초 | brand=브랜드 / branding=브랜드 구축 / identity=정체성 / slogan=슬로건 / tagline=브랜드 홍보 문구 / campaign=캠페인 / awareness=인지도 / positioning=시장 내 위치 설정 / differentiate=차별화하다 / strategy=전략
시장 조사 | market research=시장 조사 / target audience=목표 고객층 / demographic=인구 통계 집단 / segment=시장 부문 / competitor=경쟁사 / consumer=소비자 / preference survey=선호도 조사 / demand=수요 / market share=시장 점유율 / insight=통찰
광고 제작 | advertisement=광고 / advertising=광고 활동 / poster=포스터 / flyer=전단 / billboard=옥외 광고판 / commercial=방송 광고 / banner=배너 / placement=광고 게재 위치 / publicity=홍보 / promote=홍보하다
디지털 채널 | website=웹사이트 / landing page=방문 시작 페이지 / subscriber=구독자 / newsletter=뉴스레터 / mailing list=메일 발송 목록 / post=게시물 / direct message=다이렉트 메시지 / opt in=참여에 동의하다 / unsubscribe=구독을 취소하다 / engagement=참여, 반응
제품 출시 | debut=첫 출시, 데뷔 / product launch=제품 출시 / release date=출시일 / roll out=단계적으로 출시하다 / preview=사전 공개 / prototype=시제품 / showcase=선보이다 / innovation=혁신 / upgrade=성능을 개선하다 / redesign=다시 설계하다
가격 책정 | pricing=가격 책정 / price point=가격대 / list price=정가 / introductory price=출시 기념 가격 / competitive price=경쟁력 있는 가격 / bundle=묶음 상품 / subscription=구독 / membership=회원 자격 / value=가치 / price increase=가격 인상
영업 상담 | prospect=잠재 고객 / sales lead=영업 잠재 고객 / sales pitch=판매 제안 / inquiry=문의 / needs=요구 사항 / recommend a product=제품을 추천하다 / quotation=견적서 / contact person=담당자 / deal=거래, 계약 / close a deal=계약을 성사시키다
목표와 수치 | sales target=판매 목표 / quota=할당량, 판매 목표 / benchmark=비교 기준 / conversion=전환 / conversion rate=전환율 / reach=도달 범위 / impression=광고 노출 / click-through rate=클릭률 / metric=지표 / analytics=분석 데이터
보도와 제휴 | press release=보도 자료 / media outlet=언론 매체 / coverage report=보도 결과 보고서 / spokesperson=대변인 / sponsor=후원하다 / sponsorship=후원 / partner=협력사, 파트너 / partnership=협력 관계 / endorsement=공개 추천, 보증 / affiliate=제휴사
성장 전략 | expand=확장하다 / expansion=확장 / attract=끌어들이다 / acquire=획득하다, 인수하다 / retention=유지 / loyalty=충성도 / referral=추천, 소개 / reputation=평판 / establish=설립하다, 확립하다 / outperform=성과가 더 좋다
`],
    ['시설과 기술', 'Facilities & Technology', '⌘', 'sage', `
건물과 시설 | facility=시설 / premises=건물과 부지 / headquarters=본사 / branch=지점 / site=장소, 부지 / warehouse floor=창고 작업 공간 / storage=보관, 저장소 / cafeteria=구내식당 / conference room=회의실 / workstation=작업대, 업무용 컴퓨터
정비와 교체 | maintain=유지 관리하다 / maintenance=유지 보수 / repair=수리하다 / technician=기술자 / mechanic=정비사 / service contract=서비스 계약 / malfunction=오작동 / breakdown=고장 / spare part=예비 부품 / troubleshoot=문제를 진단하고 해결하다
공사와 설비 | construction=공사, 건설 / demolition=철거 / refurbish=개보수하다 / remodel=개조하다 / plumbing=배관 설비 / wiring=배선 / ventilation=환기 / heating=난방 / air conditioning=냉방 / insulation=단열재, 단열
안전 관리 | emergency=비상 상황 / evacuation=대피 / evacuation route=대피 경로 / fire drill=화재 대피 훈련 / warning sign=경고 표지 / hazard=위험 요소 / protective gear=보호 장비 / first aid=응급처치 / comply=준수하다 / safety guideline=안전 지침
보안과 출입 | security=보안 / access card=출입 카드 / visitor pass=방문자 출입증 / authorize access=출입을 승인하다 / lock=잠그다 / surveillance=감시 / password=비밀번호 / authenticate=인증하다 / confidential information=기밀 정보 / privacy=개인정보 보호, 사생활
컴퓨터와 장비 | device=기기, 장치 / monitor screen=모니터 화면 / keyboard=키보드 / printer=프린터 / scanner=스캐너 / cable=케이블 / adapter=어댑터 / outlet=전기 콘센트 / charger=충전기 / equipment=장비
소프트웨어 | software=소프트웨어 / hardware=하드웨어 / operating system=운영 체제 / browser=브라우저 / spreadsheet=스프레드시트 / database=데이터베이스 / interface=인터페이스 / configuration=설정, 구성 / license=사용권, 면허 / compatibility=호환성
파일과 공유 | upload=업로드하다 / download=다운로드하다 / backup=백업 / folder=폴더 / link=링크 / share=공유하다 / sync=동기화하다 / merge=병합하다 / restore=복구하다 / encrypt=암호화하다
온라인 지원 | service outage=서비스 중단 / network=네트워크 / server status=서버 상태 / connectivity=연결 상태 / bandwidth=대역폭 / technical support=기술 지원 / remote access=원격 접속 / user account=사용자 계정 / reset=초기화하다 / patch=수정 프로그램
품질과 생산 | production=생산 / assembly=조립 / assembly line=조립 라인 / inspection=검사 / quality control=품질 관리 / compliance=규정 준수 / efficiency=효율성 / downtime=가동 중단 시간 / process improvement=공정 개선 / automation=자동화
`],
    ['독해 핵심 표현', 'Reading & Business Phrases', '≡', 'gold', `
시간과 일정 | in advance=미리 / on time=정각에 / by then=그때까지 / no later than=늦어도 그때까지 / at least=적어도 / up to=최대 / ahead of schedule=예정보다 일찍 / behind schedule=예정보다 늦게 / effective immediately=즉시 효력이 있는 / until further notice=추후 공지가 있을 때까지
공지에 자주 쓰는 말 | as of=부터, 기준으로 / as scheduled=예정대로 / be advised that=다음을 알려 드립니다 / take effect=발효되다 / be subject to=영향이나 적용을 받다 / due to=때문에 / in effect=시행 중인 / in progress=진행 중인 / under review=검토 중인 / for the time being=당분간
조건 연결 | unless=~하지 않는 한 / provided that=~라는 조건으로 / as long as=~하는 한 / in case of=~의 경우에 / if necessary=필요한 경우 / subject to approval=승인을 조건으로 / depending on=~에 따라 / regardless of=~에 관계없이 / otherwise=그렇지 않으면 / whether or not=~이든 아니든
근거와 목적 | according to=~에 따르면 / because of=~때문에 / in light of=~을 고려하여 / in response to=~에 대응하여 / on behalf of=~을 대신하여 / with regard to=~에 관하여 / for the purpose of=~을 목적으로 / in order to=~하기 위해 / account for=설명하다, 차지하다 / result in=~을 초래하다
비교와 전환 | although=비록 ~이지만 / despite=~에도 불구하고 / whereas=반면에 / however=그러나 / nevertheless=그럼에도 불구하고 / in contrast=대조적으로 / similarly=마찬가지로 / instead=대신에 / rather than=~보다는 / compared with=~와 비교하면
추가와 순서 | furthermore=게다가 / in addition=추가로 / moreover=더욱이 / as well as=~뿐만 아니라 / first of all=우선 / subsequently=그 후에 / meanwhile=그동안, 한편 / beforehand=사전에 / eventually=마침내 / shortly=곧
수량과 변화 | approximately=대략 / nearly=거의 / roughly=대략 / considerably=상당히 / slightly=약간 / steadily=꾸준히 / sharply=급격히 / respectively=각각 순서대로 / on average=평균적으로 / in total=총, 합계로
업무 동사구 | carry out=수행하다 / set up=설치하다, 준비하다 / fill out=양식을 작성하다 / sign up=신청하다 / hand in=제출하다 / look into=조사하다 / go over=검토하다 / put off=미루다 / take over=인계받다 / rule out=가능성을 배제하다
결재와 검토 | be responsible for=~을 담당하다 / be eligible for=~을 받을 자격이 있다 / be aware of=~을 알고 있다 / be willing to=기꺼이 ~하다 / be required to=~해야 한다 / make sure=확실히 하다 / keep track of=계속 상황을 파악하다 / take into account=고려하다 / come to an agreement=합의하다 / comply with=~을 준수하다
요청과 마무리 | at your convenience=편하실 때 / as soon as possible=가능한 한 빨리 / upon request=요청 시 / free of charge=무료로 / in person=직접 / by email=이메일로 / enclosed=동봉된 / look forward to=~을 기대하다 / feel free to=부담 없이 ~하다 / thank you for your patience=기다려 주셔서 감사합니다
`],
  ];

  function markTerm(sentence, term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return sentence.replace(new RegExp(`\\b${escaped}\\b`, 'i'), '[$&]');
  }

  const parseSentences = (source, index) => source?.[index]?.trim().split('\n').map(line => line.split(' | '));

  window.RALLY_STAGES = curriculum.map(([title, en, icon, color, content], stageIndex) => {
    const examples = parseSentences(window.RALLY_EXAMPLES, stageIndex);
    const translations = parseSentences(window.RALLY_TRANSLATIONS, stageIndex);
    const visuals = window.RALLY_VISUALS?.[stageIndex];
    const rows = typeof content === 'string'
      ? content.trim().split('\n').map(line => {
          const [label, entries] = line.split(' | ');
          return [label, entries.split(' / ').map(entry => {
            const [en, ko] = entry.split('=');
            return { en, ko };
          })];
        })
      : content;
    return {
      title, en, icon, color, course: '700', audioBank: stageIndex + 1, number: stageIndex + 1,
      rounds: rows.map(([label, words], roundIndex) => ({
        label, index: roundIndex, stage: stageIndex, course: '700', id: `${stageIndex + 1}-${roundIndex + 1}`,
        words: words.map((word, wordIndex) => {
          const sample = examples?.[roundIndex]?.[wordIndex];
          return {
            ...word,
            course: '700',
            stage: stageIndex,
            example: word.example || (sample && markTerm(sample, word.en)),
            translation: word.translation || translations?.[roundIndex]?.[wordIndex],
            visual: visuals?.[roundIndex]?.[wordIndex],
            id: `${stageIndex + 1}-${roundIndex + 1}-${wordIndex + 1}`,
          };
        }),
      })),
    };
  });
})();
