package com.healthcare.billing.config;

import com.healthcare.billing.model.BillItem;
import com.healthcare.billing.model.Invoice;
import com.healthcare.billing.repository.InvoiceRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedInvoices(InvoiceRepository repo) {
        return args -> {
            Invoice inv1 = new Invoice();
            inv1.setInvoiceNumber("INV-2026-001");
            inv1.setPatientId(1L);
            inv1.setPatientName("John Smith");
            inv1.setTotalAmount(700);
            inv1.setInsuranceCoverage(490);
            inv1.setPatientResponsibility(210);
            inv1.setStatus("PAID");
            inv1.setItems(List.of(
                new BillItem("General Consultation", "CON-001", 1, 150),
                new BillItem("Blood Panel Test", "LAB-012", 1, 250),
                new BillItem("X-Ray (Chest)", "RAD-003", 1, 300)
            ));

            Invoice inv2 = new Invoice();
            inv2.setInvoiceNumber("INV-2026-002");
            inv2.setPatientId(2L);
            inv2.setPatientName("Emily Johnson");
            inv2.setTotalAmount(235);
            inv2.setInsuranceCoverage(164.50);
            inv2.setPatientResponsibility(70.50);
            inv2.setStatus("PENDING");
            inv2.setItems(List.of(
                new BillItem("Follow-up Visit", "CON-002", 1, 100),
                new BillItem("Prescription Medication", "RX-045", 3, 45)
            ));

            Invoice inv3 = new Invoice();
            inv3.setInvoiceNumber("INV-2026-003");
            inv3.setPatientId(3L);
            inv3.setPatientName("Michael Williams");
            inv3.setTotalAmount(2150);
            inv3.setInsuranceCoverage(1505);
            inv3.setPatientResponsibility(645);
            inv3.setStatus("OVERDUE");
            inv3.setItems(List.of(
                new BillItem("Emergency Room Visit", "ER-001", 1, 800),
                new BillItem("CT Scan", "RAD-010", 1, 1200),
                new BillItem("IV Administration", "NUR-005", 2, 75)
            ));

            repo.saveAll(List.of(inv1, inv2, inv3));
        };
    }
}
