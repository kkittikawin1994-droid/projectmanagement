# Project Activity Tracker

GitHub Pages: `https://kkittikawin1994-droid.github.io/projectmanagement/`

แอปสำหรับติดตาม activity ในโปรเจคแบบละเอียดระดับชั่วโมงและวัน โดยรองรับ:

- เพิ่มงานพร้อมวันเวลาเริ่ม-สิ้นสุด
- ระบุลำดับก่อนหลังด้วย dependency
- ดูงานที่ต้องทำตอนนี้และวันนี้
- แจ้งเตือนงานที่ใกล้ถึงเวลา งานติด dependency และงานเลยกำหนด
- รองรับ browser notification เมื่อเปิดสิทธิ์แจ้งเตือน
- เก็บข้อมูลไว้ในเครื่องผ่าน `localStorage`

## วิธีใช้งาน

1. เปิดไฟล์ `/Users/kittikawin/Downloads/project mangement/index.html` ใน browser
2. เพิ่ม activity จากฟอร์มด้านซ้าย
3. เลือกงานก่อนหน้าในช่อง `งานที่ต้องทำก่อน`
4. กด `เปิดแจ้งเตือนเบราว์เซอร์` หากต้องการ popup เตือนเมื่อถึงเวลา
5. ดูภาพรวมจากส่วน `สรุปภาพรวมวันนี้`, `สิ่งที่ต้องทำตอนนี้ / วันนี้`, `ลำดับก่อนหลัง` และ `Timeline รายวัน`

หรือรันแบบ `localhost`:

```bash
./start.sh
```

แล้วเปิด [http://localhost:4173](http://localhost:4173)

## หมายเหตุ

- ปุ่ม `โหลดตัวอย่าง` จะเติมข้อมูลเดโม
- ปุ่ม `ล้างข้อมูล` จะลบข้อมูลที่เก็บไว้ใน browser
- แอปนี้เป็น frontend ล้วน ยังไม่มี backend
- ถ้าต้องการให้ browser notification ทำงานเสถียรกว่าเดิม ให้เปิดผ่าน `localhost` เช่น `python3 -m http.server 4173`
- ถ้าต้องการรันผ่าน GitHub ให้ตั้ง `Settings > Pages > Build and deployment > Source` เป็น `Deploy from a branch`, เลือก `main` และ `/ (root)` แล้วใช้งานผ่าน URL ด้านบน
