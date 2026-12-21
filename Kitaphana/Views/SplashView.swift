import SwiftUI

/// Port of SplashActivity: slowly rotating colour "mesh", logo scale-in, app name fade-in.
struct SplashView: View {
    let seasonal: Bool
    @State private var rotation = 0.0
    @State private var logoIn = false
    @State private var nameIn = false

    var body: some View {
        ZStack {
            VStack(spacing: 20) {
                Image(SeasonIcon.splashImageName(enabled: seasonal))
                    .resizable()
                    .scaledToFill()
                    .frame(width: 150, height: 150)
                    .clipShape(RoundedRectangle(cornerRadius: 50))
                    .shadow(color: .black.opacity(0.35), radius: 12, y: 6)
                    .scaleEffect(logoIn ? 1 : 0.2)
                    .opacity(logoIn ? 1 : 0)
                Text("Türkmenistanyň Dermanlyk Ösümlikleri")
                    .font(AppFont.framd(28, bold: true))
                    .foregroundStyle(Color(hex: 0xFDFDFD))
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 24)
                    .opacity(nameIn ? 1 : 0)
            }

            VStack {
                Text("Türkmenistanyň Milli Lideri,\nGahryman Arkagymyz,\nGurbanguly Berdimuhamedow")
                    .font(AppFont.framd(14))
                    .foregroundStyle(Color(hex: 0xF1FFEC))
                    .multilineTextAlignment(.center)
                    .padding(.top, 24)
                Spacer()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        // The rotating 1200 pt mesh sits in the background so it never affects the layout.
        .background {
            ZStack {
                Palette.splashBackground
                ZStack {
                    blob(Color(hex: 0xF1FFEC, opacity: 0.7), size: 600).offset(x: -300, y: -300)
                    blob(Palette.bluredMainGreen, size: 800).offset(x: 200, y: 200)
                    blob(Color(hex: 0x7EA084, opacity: 0.67), size: 700)
                    blob(Color(hex: 0xF1FFEC, opacity: 0.7), size: 500).offset(x: 350, y: -250).opacity(0.4)
                }
                .frame(width: 1200, height: 1200)
                .rotationEffect(.degrees(rotation))
            }
            .ignoresSafeArea()
            .clipped()
            .allowsHitTesting(false)
        }
        .onAppear {
            withAnimation(.linear(duration: 15).repeatForever(autoreverses: false)) { rotation = 180 }
            withAnimation(.easeInOut(duration: 1.5)) { logoIn = true }
            withAnimation(.easeIn(duration: 1.0).delay(0.8)) { nameIn = true }
        }
    }

    private func blob(_ color: Color, size: CGFloat) -> some View {
        Circle()
            .fill(RadialGradient(colors: [color, .clear], center: .center, startRadius: 0, endRadius: size / 2))
            .frame(width: size, height: size)
    }
}
