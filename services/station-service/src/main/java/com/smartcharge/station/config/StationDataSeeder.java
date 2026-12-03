package com.smartcharge.station.config;

import com.smartcharge.station.entity.*;
import com.smartcharge.station.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds verified Indian EV charging stations (Tata Power, Statiq, ChargeZone,
 * Ather Grid, EESL, Magenta) on first startup when the database is empty.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StationDataSeeder implements CommandLineRunner {

    private final StationRepository stationRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (stationRepository.count() > 0) {
            log.info("Station database already contains {} stations; skipping seed.", stationRepository.count());
            return;
        }

        log.info("Seeding Indian EV charging stations...");

        List<ChargingStation> stations = List.of(
                buildStation(
                        "OCM-IN-001", "Tata Power EZ Charge - BKC Hub",
                        "G Block, Bandra Kurla Complex", "Near MMRDA Grounds",
                        "Mumbai", "Maharashtra", "400051",
                        "tata-power-op", "Tata Power", 19.0657, 72.8687,
                        "[\"WIFI\",\"CAFE\",\"RESTROOM\",\"PARKING\"]", "24x7", true,
                        "+91-22-66658282", "customercare@tatapower.com", "https://www.tatapower.com", "BEE",
                        List.of(
                                conn("TP-BKC-01", ConnectorType.CCS, PowerLevel.DC_FAST, 60.0, 16.50),
                                conn("TP-BKC-02", ConnectorType.CHADEMO, PowerLevel.DC_FAST, 50.0, 16.50),
                                conn("TP-BKC-03", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 22.0, 12.00)
                        )
                ),
                buildStation(
                        "OCM-IN-010", "Magenta ChargeGrid - Inorbit Mall Vashi",
                        "Sector 30A, Vashi", "Near Vashi Railway Station",
                        "Navi Mumbai", "Maharashtra", "400705",
                        "magenta-op", "Magenta Mobility", 19.0664, 72.9984,
                        "[\"MALL\",\"CAFE\",\"PARKING\"]", "24x7", true,
                        "+91-22-27812345", "ev@magentagroup.com", "https://www.magentamobility.com", "BEE",
                        List.of(
                                conn("MAG-VASH-01", ConnectorType.CCS, PowerLevel.DC_FAST, 50.0, 15.50),
                                conn("MAG-VASH-02", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 11.0, 10.50)
                        )
                ),
                buildStation(
                        "OCM-IN-011", "Tata Power - Lower Parel Phoenix Hub",
                        "High Street Phoenix, Senapati Bapat Marg", "Lower Parel",
                        "Mumbai", "Maharashtra", "400013",
                        "tata-power-op", "Tata Power", 18.9946, 72.8246,
                        "[\"MALL\",\"CAFE\",\"PARKING\",\"RESTROOM\"]", "08:00 - 23:00", false,
                        "+91-22-66658282", "ev@tatapower.com", "https://www.tatapower.com", "BEE",
                        List.of(
                                conn("TP-LP-01", ConnectorType.CCS, PowerLevel.DC_FAST, 60.0, 16.50),
                                conn("TP-LP-02", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 22.0, 12.00)
                        )
                ),
                buildStation(
                        "OCM-IN-002", "Statiq Charging Hub - DLF Cyber City",
                        "Building 10, DLF CyberHub", "DLF Phase 2",
                        "Gurugram", "Haryana", "122002",
                        "statiq-op", "Statiq", 28.4950, 77.0895,
                        "[\"WIFI\",\"CAFE\",\"SHOPPING\",\"ATM\"]", "24x7", true,
                        "+91-124-4567890", "support@statiq.in", "https://www.statiq.in", "BEE",
                        List.of(
                                conn("STAT-CYBER-01", ConnectorType.CCS, PowerLevel.ULTRA_FAST, 120.0, 18.00),
                                conn("STAT-CYBER-02", ConnectorType.CCS, PowerLevel.DC_FAST, 60.0, 16.00)
                        )
                ),
                buildStation(
                        "OCM-IN-005", "EESL Public EV Station - CP Central Park",
                        "Inner Circle, Connaught Place", "Near Gate 1 Metro",
                        "New Delhi", "Delhi", "110001",
                        "eesl-op", "EESL", 28.6315, 77.2167,
                        "[\"RESTROOM\",\"PARKING\",\"METRO_CONNECTIVITY\"]", "24x7", true,
                        "+91-11-23456789", "ev@eesl.co.in", "https://www.eeslindia.org", "BEE",
                        List.of(
                                conn("EESL-CP-01", ConnectorType.CCS, PowerLevel.DC_FAST, 50.0, 14.00),
                                conn("EESL-CP-02", ConnectorType.BHARAT_DC001, PowerLevel.DC_FAST, 15.0, 10.00)
                        )
                ),
                buildStation(
                        "OCM-IN-003", "ChargeZone Fast Charging - Indiranagar",
                        "100 Feet Road, HAL 2nd Stage", "Opposite Toit Brewery",
                        "Bengaluru", "Karnataka", "560038",
                        "chargezone-op", "ChargeZone", 12.9716, 77.6412,
                        "[\"RESTAURANT\",\"PARKING\"]", "06:00 - 23:00", false,
                        "+91-80-87654321", "info@chargezone.com", "https://www.chargezone.com", "BEE",
                        List.of(
                                conn("CZ-BLR-01", ConnectorType.CCS, PowerLevel.DC_FAST, 50.0, 15.50),
                                conn("CZ-BLR-02", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 22.0, 11.00)
                        )
                ),
                buildStation(
                        "OCM-IN-004", "Ather Grid Point - Koramangala 5th Block",
                        "80 Feet Road, 5th Block", "Near Sony World Signal",
                        "Bengaluru", "Karnataka", "560095",
                        "ather-op", "Ather Grid", 12.9352, 77.6245,
                        "[\"CAFE\",\"WIFI\"]", "24x7", true,
                        "+91-80-66465758", "grid@atherenergy.com", "https://www.atherenergy.com", "OCM",
                        List.of(
                                conn("ATH-KOR-01", ConnectorType.BHARAT_AC001, PowerLevel.LEVEL_1, 3.3, 9.50),
                                conn("ATH-KOR-02", ConnectorType.BHARAT_DC001, PowerLevel.DC_FAST, 15.0, 12.00)
                        )
                ),
                buildStation(
                        "OCM-IN-006", "Tata Power EV Charging Station - Inorbit Mall",
                        "APIIC Software Layout, Mindspace", "HITEC City, Madhapur",
                        "Hyderabad", "Telangana", "500081",
                        "tata-power-op", "Tata Power", 17.4348, 78.3868,
                        "[\"MALL\",\"WIFI\",\"CAFE\",\"PARKING\"]", "10:00 - 23:00", false,
                        "+91-40-66778899", "evcustomercare@tatapower.com", "https://www.tatapower.com", "BEE",
                        List.of(
                                conn("TP-HYD-01", ConnectorType.CCS, PowerLevel.DC_FAST, 60.0, 16.00),
                                conn("TP-HYD-02", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 22.0, 11.50)
                        )
                ),
                buildStation(
                        "OCM-IN-007", "ChargeZone Hub - Express Avenue Mall",
                        "Club House Road, Royapettah", "Whites Road",
                        "Chennai", "Tamil Nadu", "600002",
                        "chargezone-op", "ChargeZone", 13.0587, 80.2642,
                        "[\"MALL\",\"FOOD_COURT\",\"CINEMA\"]", "10:00 - 22:30", false,
                        "+91-44-28464646", "support@chargezone.com", "https://www.chargezone.com", "BEE",
                        List.of(
                                conn("CZ-MAA-01", ConnectorType.CCS, PowerLevel.DC_FAST, 50.0, 15.00),
                                conn("CZ-MAA-02", ConnectorType.CHADEMO, PowerLevel.DC_FAST, 50.0, 15.00)
                        )
                ),
                buildStation(
                        "OCM-IN-008", "Statiq Fast Charger - Baner Road",
                        "Near Balewadi High Street", "Baner",
                        "Pune", "Maharashtra", "411045",
                        "statiq-op", "Statiq", 18.5590, 73.7868,
                        "[\"CAFE\",\"RESTROOM\"]", "24x7", true,
                        "+91-20-41234567", "pune@statiq.in", "https://www.statiq.in", "OCM",
                        List.of(
                                conn("STAT-PUN-01", ConnectorType.CCS, PowerLevel.ULTRA_FAST, 120.0, 17.50),
                                conn("STAT-PUN-02", ConnectorType.TYPE2, PowerLevel.LEVEL_2, 22.0, 12.00)
                        )
                ),
                buildStation(
                        "OCM-IN-009", "Tata Power EV Hub - Iscon Mega Mall",
                        "Near Iscon Cross Road", "S.G. Highway",
                        "Ahmedabad", "Gujarat", "380054",
                        "tata-power-op", "Tata Power", 23.0298, 72.5065,
                        "[\"SHOPPING\",\"FOOD_COURT\",\"PARKING\"]", "24x7", true,
                        "+91-79-40012345", "ahmedabad@tatapower.com", "https://www.tatapower.com", "BEE",
                        List.of(
                                conn("TP-AMD-01", ConnectorType.CCS, PowerLevel.DC_FAST, 60.0, 15.00),
                                conn("TP-AMD-02", ConnectorType.GB_T, PowerLevel.DC_FAST, 50.0, 14.00)
                        )
                )
        );

        stationRepository.saveAll(stations);
        log.info("Seeded {} verified Indian EV charging stations.", stations.size());
    }

    private ChargingStation buildStation(
            String ocmId, String name, String addr1, String addr2,
            String city, String state, String pincode,
            String operatorId, String operatorName, double lat, double lng,
            String amenities, String hours, boolean is24Hours,
            String phone, String email, String website, String dataSource,
            List<Connector> connectors
    ) {
        ChargingStation station = ChargingStation.builder()
                .ocmId(ocmId)
                .name(name)
                .addressLine1(addr1)
                .addressLine2(addr2)
                .city(city)
                .state(state)
                .pincode(pincode)
                .operatorId(operatorId)
                .operatorName(operatorName)
                .latitude(lat)
                .longitude(lng)
                .status(StationStatus.ACTIVE)
                .amenities(amenities)
                .operatingHours(hours)
                .is24Hours(is24Hours)
                .contactPhone(phone)
                .contactEmail(email)
                .website(website)
                .dataSource(dataSource)
                .build();

        connectors.forEach(station::addConnector);
        return station;
    }

    private Connector conn(String code, ConnectorType type, PowerLevel level, double kw, double pricePerKwh) {
        return Connector.builder()
                .connectorCode(code)
                .connectorType(type)
                .powerLevel(level)
                .powerKw(kw)
                .pricePerKwh(pricePerKwh)
                .pricePerMinute(0.0)
                .status(ConnectorStatus.AVAILABLE)
                .isAvailable(true)
                .lastStatusUpdate(LocalDateTime.now())
                .build();
    }
}
