# Atlas da restauração de imagens

Explore as etapas de uma rede de restauração com medições de microscopia de fluorescência. Compare a entrada, a saída e a referência no mesmo recorte. A referência usa 42 quadros reservados à avaliação. As imagens e os valores vêm das execuções registradas. A navegação reproduz os resultados sem treinar redes no navegador.

[Explorar o atlas](https://cristiancamargo.com/research/image-restoration/atlas/) · [Primeiro preprint](https://doi.org/10.5281/zenodo.25163957) · [Medições repetidas](https://doi.org/10.5281/zenodo.25397957)

## Como usar

Abra `index.html` em um navegador moderno ou sirva a pasta como arquivos estáticos. Comece pela leitura guiada. O modo completo permite comparar etapas, trocar a quantidade de quadros e inspecionar os mapas. As etapas posteriores à 115 são exploratórias e ficam fora do segundo preprint.

[Abrir o mapa vertical com oito capturas](https://cristiancamargo.com/research/image-restoration/atlas/?recorte=308&n=8&modo=full&etapa=input#vertical). No simulador, use **Ver mapa vertical** e escolha uma captura em **Seguir**. Abra os blocos internos para ver o efeito de cada operação. Toque em uma miniatura para inspecionar a mesma entrada no mapa horizontal. Os valores acompanham o ponto marcado nas imagens principais.

Os três diagramas ampliáveis reproduzem a figura 2 de P1 (página 4) e as figuras 1 e 2 de P34 (páginas 2 e 3), recortadas dos PDFs publicados em português. A coluna Média corresponde a uma passagem da rede sobre a média bruta. A 105 calcula a média das saídas individuais. A referência fica separada.

Para incorporar a uma aplicação, fixe a revisão do submódulo no repositório consumidor.

```sh
git submodule add -b main https://github.com/cristiancmrg/image-restoration-atlas.git vendor/image-restoration-atlas
git submodule update --init -- vendor/image-restoration-atlas
```

Preserve a estrutura da pasta `dados/`, os arquivos de interface, `LICENSE` e `NOTICE` na cópia estática. Exclua os metadados Git. O atlas usa caminhos relativos e pode ser servido em uma subpasta com barra final.

## Autoria e licenças

[Cristian Camargo Filho](https://orcid.org/0009-0001-9223-3965), pesquisador independente. O Codex, da OpenAI, auxiliou na implementação, documentação e verificação.

- O código segue a [PolyForm Noncommercial 1.0.0](LICENSE), assim como o [projeto de restauração](https://github.com/cristiancmrg/ImageRestoration). Para solicitar autorização comercial separada, entre em contato com a [Zarpyon](https://zarpyon.com/contact/).
- Os textos e figuras originais dos preprints seguem a [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- O [FMD](https://doi.org/10.7274/r0-ed2r-4052) e suas adaptações seguem a [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Os autores, as alterações e os créditos estão em [NOTICE](NOTICE).
