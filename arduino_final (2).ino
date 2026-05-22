/*
  Soil NPK + DHT22 Monitor — Arduino Uno
  Sends CSV to ESP8266 over SoftwareSerial (D3/D4)
  
  KEY FIX: Only one SoftwareSerial listens at a time.
  rs485 is stopped before DHT read and before ESP send.
  espSerial is stopped before NPK read.
*/

#include <SoftwareSerial.h>
#include <ModbusMaster.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

// --- PINS ---
#define MAX485_DE_RE_PIN 7
#define NPK_RX_PIN       10
#define NPK_TX_PIN       11
#define ESP_RX_PIN       3
#define ESP_TX_PIN       4
#define DHT_PIN          2
#define DHT_TYPE         DHT22

// --- LCD ADDRESSES ---
#define LCD_NPK_ADDR 0x26
#define LCD_T_H_ADDR 0x27

// --- MODBUS (unchanged from your original) ---
#define NPK_SLAVE_ID       1
#define NPK_START_REGISTER 30
#define NPK_REGISTER_COUNT 3

// --- OBJECTS ---
SoftwareSerial rs485(NPK_RX_PIN, NPK_TX_PIN);
SoftwareSerial espSerial(ESP_RX_PIN, ESP_TX_PIN);
ModbusMaster node;
DHT dht(DHT_PIN, DHT_TYPE);
LiquidCrystal_I2C lcdNPK(LCD_NPK_ADDR, 16, 2);
LiquidCrystal_I2C lcdTH(LCD_T_H_ADDR, 16, 2);

// --- GLOBALS ---
uint16_t N = 0, P = 0, K = 0;
float humidity    = 0.0;
float temperature = 0.0;
bool  dhtValid    = false;

unsigned long previousMillis = 0;
const long interval = 6000; // 6s — gives DHT22 enough breathing room

// --- PROTOTYPES ---
void preTransmission();
void postTransmission();
void readNPK();
void readDHT();
void displayData();
void sendToESP();
void initializeLCD(LiquidCrystal_I2C &lcd, const char* title);

// ====================================================================
void setup() {
  Serial.begin(9600);

  pinMode(MAX485_DE_RE_PIN, OUTPUT);
  digitalWrite(MAX485_DE_RE_PIN, LOW);

  // Start rs485 first, espSerial stays off until needed
  rs485.begin(4800);
  node.begin(NPK_SLAVE_ID, rs485);
  node.preTransmission(preTransmission);
  node.postTransmission(postTransmission);

  dht.begin();

  Wire.begin();
  initializeLCD(lcdNPK, "Soil NPK");
  initializeLCD(lcdTH,  "Temp/Humidity");

  lcdNPK.print("Sensor Monitor");
  lcdNPK.setCursor(0, 1);
  lcdNPK.print("NPK Ready...");
  lcdTH.print("Sensor Monitor");
  lcdTH.setCursor(0, 1);
  lcdTH.print("T/H Ready...");

  // Let DHT22 stabilise — it needs 1-2s after power on
  delay(3000);
  Serial.println("Setup done.");
}

// ====================================================================
void loop() {
  unsigned long currentMillis = millis();
  if (currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;
    readNPK();   // uses rs485 SoftwareSerial
    readDHT();   // stops rs485 first, then reads DHT
    displayData();
    sendToESP(); // uses espSerial
  }
}

// ====================================================================
void preTransmission()  { digitalWrite(MAX485_DE_RE_PIN, HIGH); }
void postTransmission() { digitalWrite(MAX485_DE_RE_PIN, LOW);  }

// ====================================================================
void readNPK() {
  N = 0; P = 0; K = 0;

  // Make sure espSerial is off and rs485 is active
  espSerial.end();
  rs485.listen();

  uint8_t result = node.readHoldingRegisters(NPK_START_REGISTER, NPK_REGISTER_COUNT);

  if (result == node.ku8MBSuccess) {
    N = node.getResponseBuffer(0);
    P = node.getResponseBuffer(1);
    K = node.getResponseBuffer(2);
    Serial.print("NPK OK: N="); Serial.print(N);
    Serial.print(" P=");        Serial.print(P);
    Serial.print(" K=");        Serial.println(K);
  } else {
    Serial.print("NPK ERR: 0x"); Serial.println(result, HEX);
    lcdNPK.clear();
    lcdNPK.setCursor(0, 0);
    lcdNPK.print("NPK Err: 0x");
    lcdNPK.print(result, HEX);
  }
}

// ====================================================================
void readDHT() {
  // CRITICAL: stop rs485 before DHT read
  // DHT22 uses precise microsecond timing — any SoftwareSerial
  // interrupt during the read corrupts it and causes 0.0 or NaN
  rs485.end();
  delay(200); // let the bus fully settle

  float h = NAN, t = NAN;

  for (int i = 0; i < 5; i++) {
    h = dht.readHumidity();
    t = dht.readTemperature();

    Serial.print("DHT attempt "); Serial.print(i + 1);
    Serial.print(": T="); Serial.print(t);
    Serial.print(" H="); Serial.println(h);

    // Reject NaN AND 0.0 — both mean a failed read
    if (!isnan(h) && !isnan(t) && h > 0.1 && t != 0.0) {
      break;
    }
    delay(2500); // DHT22 min interval between reads
  }

  // Restore rs485 after DHT is done
  rs485.begin(4800);

  if (!isnan(h) && !isnan(t) && h > 0.1 && t != 0.0) {
    humidity    = h;
    temperature = t;
    dhtValid    = true;
    Serial.print("DHT OK: T="); Serial.print(temperature);
    Serial.print("C H=");       Serial.print(humidity); Serial.println("%");
  } else {
    dhtValid = false;
    Serial.println("DHT failed — keeping last good value on display");
  }
}

// ====================================================================
void displayData() {
  // LCD 1 — NPK
  lcdNPK.clear();
  lcdNPK.setCursor(0, 0);
  lcdNPK.print("N:"); lcdNPK.print(N);
  lcdNPK.print(" P:"); lcdNPK.print(P);
  lcdNPK.setCursor(0, 1);
  lcdNPK.print("K:"); lcdNPK.print(K);
  lcdNPK.print(" mg/kg");

  // LCD 2 — Temp / Humidity
  lcdTH.clear();
  lcdTH.setCursor(0, 0);
  if (dhtValid) {
    lcdTH.print("Temp: ");
    lcdTH.print(temperature, 1);
    lcdTH.print((char)223);
    lcdTH.print("C");
  } else {
    lcdTH.print("Temp: Wait...");
  }
  lcdTH.setCursor(0, 1);
  if (dhtValid) {
    lcdTH.print("Hum : ");
    lcdTH.print(humidity, 1);
    lcdTH.print("%");
  } else {
    lcdTH.print("Hum : Wait...");
  }
}

// ====================================================================
// Send CSV to ESP: N,P,K,temperature,humidity
void sendToESP() {
  // Stop rs485 and start espSerial
  rs485.end();
  espSerial.begin(9600);
  delay(50); // small settle time

  String csv = String(N)              + "," +
               String(P)              + "," +
               String(K)              + "," +
               String(temperature, 1) + "," +
               String(humidity, 1);

  espSerial.println(csv); // \n is the line terminator ESP waits for

  Serial.print("Sent to ESP: ");
  Serial.println(csv);

  espSerial.end();
  rs485.begin(4800); // restore rs485 for next NPK read
}

// ====================================================================
void initializeLCD(LiquidCrystal_I2C &lcd, const char* title) {
  lcd.init();
  lcd.backlight();
  lcd.clear();
  lcd.print(title);
}
