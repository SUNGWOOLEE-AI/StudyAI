/**
 * 테스트 시드 데이터 스크립트
 * 실행: npx ts-node src/scripts/seed-data.ts
 */
import "reflect-metadata";
import { AppDataSource } from "../config/data-source";
import { User } from "../entities/User";
import { Product } from "../modules/payment/entities/Product";
import { AnalysisGuideline } from "../entities/AnalysisGuideline";

async function seed() {
    await AppDataSource.initialize();
    console.log("DB 연결 완료");

    const userRepo = AppDataSource.getRepository(User);
    const productRepo = AppDataSource.getRepository(Product);
    const guidelineRepo = AppDataSource.getRepository(AnalysisGuideline);

    // 1. 테스트 사용자
    const existingUser = await userRepo.findOne({ where: { email: "test@studyai.kr" } });
    if (!existingUser) {
        const user = userRepo.create({
            email: "test@studyai.kr",
            name: "테스트 사용자",
            phone: "01012345678",
            role: "user",
            isActive: true,
        });
        await userRepo.save(user);
        console.log("테스트 사용자 생성:", user.id);
    } else {
        console.log("테스트 사용자 이미 존재:", existingUser.id);
    }

    // 2. 상품 시드
    const products = [
        {
            name: "생기부 분석 1회권",
            code: "ANALYSIS_1",
            price: 9900,
            description: "생기부 1회 정밀 분석 (PDF 다운로드 포함)",
            metadata: { analysisCount: 1 },
        },
        {
            name: "생기부 분석 3회권",
            code: "ANALYSIS_3",
            price: 24900,
            description: "생기부 3회 정밀 분석 (PDF 다운로드 포함)",
            metadata: { analysisCount: 3 },
        },
        {
            name: "생기부 분석 무제한 (30일)",
            code: "ANALYSIS_UNLIMITED_30",
            price: 49900,
            description: "30일간 무제한 생기부 분석",
            metadata: { analysisCount: -1, validDays: 30 },
        },
    ];

    for (const p of products) {
        const existing = await productRepo.findOne({ where: { code: p.code } });
        if (!existing) {
            const product = productRepo.create(p);
            await productRepo.save(product);
            console.log(`상품 생성: ${p.name} (${p.code})`);
        } else {
            console.log(`상품 이미 존재: ${p.name} (${p.code})`);
        }
    }

    // 3. 기본 분석 가이드라인
    const existingGuideline = await guidelineRepo.findOne({
        where: { guidelineName: "기본 생기부 분석 가이드라인" },
    });
    if (!existingGuideline) {
        const guideline = guidelineRepo.create({
            guidelineName: "기본 생기부 분석 가이드라인",
            version: "1.0",
            description: "학생부 종합전형 기반 세특 분석 기본 가이드라인",
            evaluationCriteria: {
                categories: [
                    { name: "학업역량", weight: 0.4, subCriteria: [
                        { name: "학업성취도", weight: 0.4 },
                        { name: "학업태도", weight: 0.3 },
                        { name: "탐구력", weight: 0.3 },
                    ] },
                    { name: "진로역량", weight: 0.4, subCriteria: [
                        { name: "전공(계열) 관련 교과 이수 노력", weight: 0.34 },
                        { name: "전공(계열) 관련 교과 성취도", weight: 0.33 },
                        { name: "진로 탐색 활동과 경험", weight: 0.33 },
                    ] },
                    { name: "공동체역량", weight: 0.2, subCriteria: [
                        { name: "협업과 소통능력", weight: 0.25 },
                        { name: "나눔과 배려", weight: 0.25 },
                        { name: "성실성과 규칙준수", weight: 0.25 },
                        { name: "리더십", weight: 0.25 },
                    ] },
                ],
            },
            scoringWeights: {
                학업역량: 0.4,
                진로역량: 0.4,
                공동체역량: 0.2,
            },
            isActive: true,
            isDefault: true,
        });
        await guidelineRepo.save(guideline);
        console.log("기본 가이드라인 생성:", guideline.id);
    } else {
        console.log("기본 가이드라인 이미 존재:", existingGuideline.id);
    }

    console.log("\n시드 데이터 완료!");
    await AppDataSource.destroy();
    process.exit(0);
}

seed().catch((err) => {
    console.error("시드 실패:", err);
    process.exit(1);
});
