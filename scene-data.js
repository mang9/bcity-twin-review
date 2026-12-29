// 필지와 권역 자료. 화면과 작업 스레드가 함께 쓴다
export const sceneData=fetch('assets/scene.json?v=11').then(r=>r.json())
